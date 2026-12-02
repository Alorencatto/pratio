import { hashSenha } from "@/lib/auth/senha"
import { assinarTokenEmail, hashToken, impressao } from "@/lib/auth/tokens"
import { DIAS_DE_TRIAL, PLANOS_SAAS } from "@/lib/config/planos"
import { env } from "@/lib/config/env"
import { candidatosDeSlug } from "@/lib/domain/slug"
import { conflito, ErroDeNegocio } from "@/lib/http/erros"
import { enviarEmail } from "@/lib/integrations/email"
import { emailVerificacao } from "@/lib/integrations/email/modelos"
import { prisma } from "@/lib/prisma"
import type { DadosCadastro } from "@/lib/schemas/auth"

export { DIAS_DE_TRIAL } from "@/lib/config/planos"

const conviteInvalido = () => conflito("CONVITE_INVALIDO", "Este convite é inválido, expirou ou já foi usado.")

async function escolherSlug(nomeNegocio: string): Promise<string> {
  for (const candidato of candidatosDeSlug(nomeNegocio)) {
    const existe = await prisma.tenant.findUnique({ where: { slug: candidato }, select: { id: true } })
    if (!existe) return candidato
  }
  throw new Error("Não foi possível gerar um slug livre.")
}

function ehViolacaoDeUnicidade(erro: unknown): boolean {
  return typeof erro === "object" && erro !== null && (erro as { code?: string }).code === "P2002"
}

export interface OpcoesDeCadastro {
  /** Como disparar o e-mail de verificação. Rotas usam `after()`; o padrão aguarda (testes e scripts). */
  agendarEnvio?: (tarefa: () => Promise<void>) => void | Promise<void>
}

/**
 * RF-001: cria usuário, tenant (em trial), membership de Dono e configuração financeira padrão,
 * tudo numa transação. A verificação de e-mail é enviada depois (falha de e-mail não desfaz o cadastro).
 */
export async function cadastrar(dados: DadosCadastro, opcoes: OpcoesDeCadastro = {}) {
  if (env().CADASTRO_SOMENTE_CONVITE && !dados.conviteToken) {
    throw new ErroDeNegocio(403, "CADASTRO_POR_CONVITE", "O cadastro está disponível por convite.")
  }
  const agendarEnvio = opcoes.agendarEnvio ?? ((tarefa) => tarefa())
  const jaExiste = await prisma.user.findUnique({ where: { email: dados.email }, select: { id: true } })
  if (jaExiste) throw conflito("EMAIL_JA_CADASTRADO", "Este e-mail já está cadastrado. Entre ou recupere a senha.")

  const passwordHash = await hashSenha(dados.senha)
  const trialAteEm = new Date(Date.now() + DIAS_DE_TRIAL * 24 * 60 * 60 * 1000)

  const convite = dados.conviteToken
    ? await prisma.convite.findUnique({ where: { tokenHash: hashToken(dados.conviteToken), tenant: { status: { not: "CANCELADO" } } }, select: { id: true, tenantId: true, email: true, papel: true, expiraEm: true, aceitoEm: true } })
    : null
  if (dados.conviteToken && (!convite || convite.aceitoEm || convite.expiraEm <= new Date())) throw conviteInvalido()
  if (convite && convite.email !== dados.email) throw conflito("EMAIL_CONVITE_DIVERGENTE", "Use o e-mail que recebeu o convite.")

  // O slug é único no banco; em corrida, tentamos de novo com o próximo candidato.
  let tentativas = 0
  for (;;) {
    const slug = await escolherSlug(dados.nomeNegocio)
    try {
      const resultado = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email: dados.email, nome: dados.nome, passwordHash },
        })
        if (convite) {
          const consumido = await tx.convite.updateMany({ where: { id: convite.id, aceitoEm: null, expiraEm: { gt: new Date() }, tenant: { status: { not: "CANCELADO" } } }, data: { aceitoEm: new Date() } })
          if (consumido.count !== 1) throw conviteInvalido()
          await tx.membership.create({ data: { userId: user.id, tenantId: convite.tenantId, papel: convite.papel } })
          await tx.auditLog.create({ data: { tenantId: convite.tenantId, userId: user.id, entidade: "Convite", entidadeId: convite.id, acao: "ACEITAR_CONVITE", depois: { papel: convite.papel, email: user.email, ...(convite.papel === "DONO" ? { eventoProduto: "cadastro", canal: "CONVITE" } : {}) } } })
          const tenant = await tx.tenant.findUniqueOrThrow({ where: { id: convite.tenantId } })
          return { user, tenant }
        }
        const tenant = await tx.tenant.create({
          data: { nome: dados.nomeNegocio, slug, email: dados.email, status: "TRIAL", trialAteEm },
        })
        await tx.membership.create({ data: { userId: user.id, tenantId: tenant.id, papel: "DONO" } })
        await tx.configFinanceira.create({ data: { tenantId: tenant.id } })
        await tx.planoSaas.createMany({
          data: PLANOS_SAAS.filter((plano) => plano.codigo === "gratis" || plano.codigo === "pro"),
          skipDuplicates: true,
        })
        const planoTrial = await tx.planoSaas.findUniqueOrThrow({ where: { codigo: "pro" }, select: { id: true } })
        await tx.assinaturaSaas.create({ data: { tenantId: tenant.id, planoId: planoTrial.id, status: "TRIAL" } })
        await tx.auditLog.create({
          data: {
            tenantId: tenant.id,
            userId: user.id,
            entidade: "Tenant",
            entidadeId: tenant.id,
            acao: "CRIAR",
            depois: { slug, status: tenant.status, eventoProduto: "cadastro", canal: "PAINEL" },
          },
        })
        return { user, tenant }
      })

      const usuarioCriado = resultado.user
      await agendarEnvio(() => enviarVerificacaoDeEmail(usuarioCriado))
      return resultado
    } catch (erro) {
      if (ehViolacaoDeUnicidade(erro) && ++tentativas < 5) {
        const emailAgora = await prisma.user.findUnique({ where: { email: dados.email }, select: { id: true } })
        if (emailAgora) throw conflito("EMAIL_JA_CADASTRADO", "Este e-mail já está cadastrado. Entre ou recupere a senha.")
        continue
      }
      throw erro
    }
  }
}

export async function enviarVerificacaoDeEmail(user: { id: string; email: string; nome: string }): Promise<void> {
  try {
    const token = await assinarTokenEmail("verificar-email", user.id, impressao(user.email))
    await enviarEmail(emailVerificacao(user.email, user.nome, token))
  } catch (erro) {
    console.warn("Falha ao enviar e-mail de verificação", erro instanceof Error ? erro.name : "desconhecido")
  }
}
