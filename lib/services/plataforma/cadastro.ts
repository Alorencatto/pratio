import { hashSenha } from "@/lib/auth/senha"
import { assinarTokenEmail, impressao } from "@/lib/auth/tokens"
import { candidatosDeSlug } from "@/lib/domain/slug"
import { conflito } from "@/lib/http/erros"
import { enviarEmail } from "@/lib/integrations/email"
import { emailVerificacao } from "@/lib/integrations/email/modelos"
import { prisma } from "@/lib/prisma"
import type { DadosCadastro } from "@/lib/schemas/auth"
import { registrarEventoProduto } from "@/lib/services/eventos-produto"

export const DIAS_DE_TRIAL = 14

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
  const agendarEnvio = opcoes.agendarEnvio ?? ((tarefa) => tarefa())
  const jaExiste = await prisma.user.findUnique({ where: { email: dados.email }, select: { id: true } })
  if (jaExiste) throw conflito("EMAIL_JA_CADASTRADO", "Este e-mail já está cadastrado. Entre ou recupere a senha.")

  const passwordHash = await hashSenha(dados.senha)
  const trialAteEm = new Date(Date.now() + DIAS_DE_TRIAL * 24 * 60 * 60 * 1000)

  // O slug é único no banco; em corrida, tentamos de novo com o próximo candidato.
  let tentativas = 0
  for (;;) {
    const slug = await escolherSlug(dados.nomeNegocio)
    try {
      const resultado = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: { email: dados.email, nome: dados.nome, passwordHash },
        })
        const tenant = await tx.tenant.create({
          data: { nome: dados.nomeNegocio, slug, email: dados.email, status: "TRIAL", trialAteEm },
        })
        await tx.membership.create({ data: { userId: user.id, tenantId: tenant.id, papel: "DONO" } })
        await tx.configFinanceira.create({ data: { tenantId: tenant.id } })
        await tx.auditLog.create({
          data: {
            tenantId: tenant.id,
            userId: user.id,
            entidade: "Tenant",
            entidadeId: tenant.id,
            acao: "CRIAR",
            depois: { slug, status: tenant.status },
          },
        })
        return { user, tenant }
      })

      const usuarioCriado = resultado.user
      await registrarEventoProduto({
        tenantId: resultado.tenant.id,
        userId: usuarioCriado.id,
        evento: "cadastro",
        entidadeId: `tenant:${resultado.tenant.id}:cadastro`,
        canal: "web",
      })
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
