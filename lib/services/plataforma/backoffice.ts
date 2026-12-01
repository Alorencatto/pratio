import { randomBytes, randomUUID } from "node:crypto"

import { hashSenha } from "@/lib/auth/senha"
import { criarSessao } from "@/lib/auth/sessao"
import { hashToken } from "@/lib/auth/tokens"
import { env } from "@/lib/config/env"
import { PLANOS_SAAS } from "@/lib/config/planos"
import { candidatosDeSlug } from "@/lib/domain/slug"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { enviarEmail } from "@/lib/integrations/email"
import { emailConvitePiloto } from "@/lib/integrations/email/modelos"
import { logInfo, logWarn } from "@/lib/observabilidade/logger"
import { prisma } from "@/lib/prisma"
import type {
  DadosAceitarConvite,
  DadosAlterarStatusTenant,
  DadosCobrancaPiloto,
  DadosConvitePiloto,
} from "@/lib/schemas/backoffice"
import { registrarEventoProduto } from "@/lib/services/eventos-produto"

const DIAS_VALIDADE_CONVITE = 7

async function garantirPlano(codigo: string) {
  const existente = await prisma.planoSaas.findUnique({ where: { codigo } })
  if (existente) return existente
  const padrao = PLANOS_SAAS.find((p) => p.codigo === codigo) ?? PLANOS_SAAS[PLANOS_SAAS.length - 1]
  return prisma.planoSaas.upsert({
    where: { codigo: padrao.codigo },
    update: {},
    create: {
      codigo: padrao.codigo,
      nome: padrao.nome,
      precoMensalCentavos: padrao.precoMensalCentavos,
      limitePedidosMes: padrao.limitePedidosMes,
      limiteProdutos: padrao.limiteProdutos,
      limiteMembros: padrao.limiteMembros,
      modulosIncluidos: [...padrao.modulosIncluidos],
    },
  })
}

async function resolverSlug(nomeNegocio: string, slugSolicitado?: string): Promise<string> {
  if (slugSolicitado) {
    const emUso = await prisma.tenant.findUnique({ where: { slug: slugSolicitado }, select: { id: true } })
    if (emUso) throw conflito("SLUG_EM_USO", "Esse endereço já está em uso.")
    return slugSolicitado
  }
  for (const candidato of candidatosDeSlug(nomeNegocio)) {
    const emUso = await prisma.tenant.findUnique({ where: { slug: candidato }, select: { id: true } })
    if (!emUso) return candidato
  }
  throw new Error("Não foi possível gerar um slug livre.")
}

/** RF-010 (#27): cria tenant convidado para o piloto com `AssinaturaSaas.status = CORTESIA`. */
export async function criarTenantConvidado(dados: DadosConvitePiloto, atorSuperAdminId: string) {
  const [slug, plano] = await Promise.all([
    resolverSlug(dados.nomeNegocio, dados.slug),
    garantirPlano(dados.planoCodigo),
  ])
  const tokenBruto = randomBytes(24).toString("hex")
  const tokenHash = hashToken(tokenBruto)
  const expiraEm = new Date(Date.now() + DIAS_VALIDADE_CONVITE * 24 * 60 * 60 * 1000)

  const resultado = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        nome: dados.nomeNegocio,
        slug,
        tipoOperacao: dados.tipoOperacao,
        status: "ATIVO",
        email: dados.emailDono,
      },
    })
    await tx.configFinanceira.create({ data: { tenantId: tenant.id } })
    await tx.assinaturaSaas.create({
      data: { tenantId: tenant.id, planoId: plano.id, status: "CORTESIA" },
    })
    const convite = await tx.convite.create({
      data: {
        tenantId: tenant.id,
        email: dados.emailDono,
        papel: "DONO",
        tokenHash,
        expiraEm,
      },
    })
    await tx.auditLog.create({
      data: {
        tenantId: tenant.id,
        userId: atorSuperAdminId,
        entidade: "Tenant",
        entidadeId: tenant.id,
        acao: "CRIAR_CONVITE_PILOTO",
        depois: {
          slug,
          statusTenant: "ATIVO",
          statusAssinatura: "CORTESIA",
          planoCodigo: plano.codigo,
          observacao: dados.observacao ?? null,
        },
      },
    })
    return { tenant, convite }
  })

  await registrarEventoProduto({
    tenantId: resultado.tenant.id,
    userId: atorSuperAdminId,
    evento: "cadastro",
    entidadeId: `tenant:${resultado.tenant.id}:cadastro`,
    canal: "backoffice",
    metadados: { origem: "convite_piloto", plano: plano.codigo },
  })

  try {
    await enviarEmail(emailConvitePiloto(dados.emailDono, dados.nomeNegocio, tokenBruto))
  } catch (erro) {
    logWarn("backoffice.convite_email_falhou", {
      tenantId: resultado.tenant.id,
      erroNome: erro instanceof Error ? erro.name : "desconhecido",
    })
  }

  logInfo("backoffice.tenant_convidado", { tenantId: resultado.tenant.id, plano: plano.codigo })
  const linkConvite = `${env().APP_URL}/convite?token=${encodeURIComponent(tokenBruto)}`
  return {
    tenant: {
      id: resultado.tenant.id,
      nome: resultado.tenant.nome,
      slug: resultado.tenant.slug,
      status: resultado.tenant.status,
      assinaturaStatus: "CORTESIA" as const,
    },
    conviteId: resultado.convite.id,
    expiraEm: expiraEm.toISOString(),
    linkConvite,
    tokenConvite: tokenBruto,
  }
}

/** Fluxo convite -> cortesia -> acesso (#27): cria usuário dono e inicia sessão. */
export async function aceitarConvitePiloto(
  dados: DadosAceitarConvite,
  origem: { userAgent?: string | null; ip?: string | null } = {},
) {
  const convite = await prisma.convite.findUnique({
    where: { tokenHash: hashToken(dados.token) },
    include: { tenant: { select: { id: true, nome: true, slug: true, status: true } } },
  })
  if (!convite || convite.aceitoEm || convite.expiraEm <= new Date()) {
    throw new ErroDeNegocio(410, "CONVITE_INVALIDO", "Este convite é inválido ou expirou.")
  }
  if (convite.tenant.status === "CANCELADO") {
    throw new ErroDeNegocio(410, "TENANT_CANCELADO", "Este negócio não está mais ativo.")
  }

  const usuarioExistente = await prisma.user.findUnique({
    where: { email: convite.email },
    select: { id: true },
  })
  if (usuarioExistente) {
    throw conflito("EMAIL_JA_CADASTRADO", "Este e-mail já possui conta. Entre com sua senha atual.")
  }

  const passwordHash = await hashSenha(dados.senha)
  const user = await prisma.$transaction(async (tx) => {
    const novoUser = await tx.user.create({
      data: {
        email: convite.email,
        nome: dados.nome,
        passwordHash,
        emailVerifiedAt: new Date(),
      },
    })
    await tx.membership.create({
      data: { userId: novoUser.id, tenantId: convite.tenantId, papel: convite.papel },
    })
    await tx.convite.update({
      where: { id: convite.id },
      data: { aceitoEm: new Date() },
    })
    await tx.auditLog.create({
      data: {
        tenantId: convite.tenantId,
        userId: novoUser.id,
        entidade: "Convite",
        entidadeId: convite.id,
        acao: "ACEITAR_CONVITE_PILOTO",
        depois: { papel: convite.papel },
      },
    })
    return novoUser
  })

  const tokens = await criarSessao({ id: user.id, superAdmin: false }, origem)
  return { user: { id: user.id, nome: user.nome }, tenant: convite.tenant, tokens }
}

/** Altera status do tenant e/ou assinatura com auditoria imutável (#27). */
export async function alterarStatusDoTenant(
  tenantId: string,
  dados: DadosAlterarStatusTenant,
  atorSuperAdminId: string,
) {
  const atual = await prisma.tenant.findUnique({
    where: { id: tenantId },
    include: { assinatura: { select: { id: true, status: true } } },
  })
  if (!atual) throw naoEncontrado("Negócio")

  await prisma.$transaction(async (tx) => {
    await tx.tenant.update({
      where: { id: tenantId },
      data: { status: dados.statusTenant },
    })
    if (dados.statusAssinatura) {
      if (atual.assinatura) {
        await tx.assinaturaSaas.update({
          where: { id: atual.assinatura.id },
          data: { status: dados.statusAssinatura },
        })
      } else {
        const plano = await garantirPlano("pro")
        await tx.assinaturaSaas.create({
          data: { tenantId, planoId: plano.id, status: dados.statusAssinatura },
        })
      }
    }
    await tx.auditLog.create({
      data: {
        tenantId,
        userId: atorSuperAdminId,
        entidade: "Tenant",
        entidadeId: tenantId,
        acao: "ALTERAR_STATUS_PLATAFORMA",
        antes: { statusTenant: atual.status, statusAssinatura: atual.assinatura?.status ?? null },
        depois: {
          statusTenant: dados.statusTenant,
          statusAssinatura: dados.statusAssinatura ?? atual.assinatura?.status ?? null,
          motivo: dados.motivo ?? null,
        },
      },
    })
  })
  logInfo("backoffice.status_alterado", { tenantId, statusTenant: dados.statusTenant })
}

/** Registra cobrança Pix manual do piloto de forma imutável em `AuditLog` (sem gateway, #27). */
export async function registrarCobrancaPiloto(
  tenantId: string,
  dados: DadosCobrancaPiloto,
  atorSuperAdminId: string,
) {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true } })
  if (!tenant) throw naoEncontrado("Negócio")

  const cobrancaId = randomUUID()
  const registro = await prisma.auditLog.create({
    data: {
      tenantId,
      userId: atorSuperAdminId,
      entidade: "CobrancaPiloto",
      entidadeId: cobrancaId,
      acao: "REGISTRAR_PIX_MANUAL",
      depois: {
        metodo: "PIX_MANUAL",
        valorCentavos: dados.valorCentavos,
        dataPagamento: dados.dataPagamento,
        referencia: dados.referencia,
        observacao: dados.observacao ?? null,
      },
    },
  })
  return {
    id: registro.entidadeId,
    registradoEm: registro.createdAt.toISOString(),
    atorId: atorSuperAdminId,
    ...dados,
  }
}

export async function listarAuditoriaDoTenant(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true, nome: true } })
  if (!tenant) throw naoEncontrado("Negócio")

  const logs = await prisma.auditLog.findMany({
    where: {
      tenantId,
      entidade: { in: ["CobrancaPiloto", "Suporte", "Tenant", "Convite"] },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      userId: true,
      entidade: true,
      entidadeId: true,
      acao: true,
      antes: true,
      depois: true,
      createdAt: true,
    },
  })
  return {
    tenant,
    eventos: logs.map((l) => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
    })),
  }
}

export { encerrarImpersonacaoSuporte, iniciarImpersonacaoSuporte } from "./impersonacao"
