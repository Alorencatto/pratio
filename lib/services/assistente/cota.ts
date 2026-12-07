import type { ContextoAssistente } from "@/lib/auth/assistente"
import { env } from "@/lib/config/env"
import {
  estadoDosCreditosAssistente,
  inicioDoProximoMesCivil,
  limiteEfetivoDeCreditos,
  mesCivilNoFuso,
  pesoDoTipoDeCredito,
  textoCotaEsgotada,
  textoCotaQuaseNoLimite,
  textoTetoCustoIaAtingido,
  type TipoCreditoAssistente,
} from "@/lib/domain/creditos-assistente"
import { intervaloDoMesCivil } from "@/lib/domain/uso-do-plano"
import { ErroDeNegocio } from "@/lib/http/erros"
import { verificarLimiteMensalIA } from "@/lib/services/ia/uso-e-limites"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export type EntradaCotaAssistente = {
  tipo: TipoCreditoAssistente
  mensagemId: string
}

function linkDoPlano() {
  return `${env().APP_URL.replace(/\/$/, "")}/assinatura`
}

async function carregarLimiteEUso(tenantId: string, agora = new Date()) {
  const db = prismaDoTenant(tenantId)
  const tenant = await db.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: {
      timezone: true,
      assinatura: { select: { plano: { select: { limiteCreditosAssistenteMes: true } } } },
    },
  })
  const mes = intervaloDoMesCivil(agora, tenant.timezone)
  const mesRef = mesCivilNoFuso(agora, tenant.timezone)
  const [consumos, extras] = await Promise.all([
    db.consumoCreditoAssistente.aggregate({
      where: { createdAt: mes },
      _sum: { creditos: true },
    }),
    db.creditoExtraAssistente.aggregate({
      where: { mesReferencia: mesRef },
      _sum: { quantidade: true },
    }),
  ])
  const usado = consumos._sum.creditos ?? 0
  const extrasMes = extras._sum.quantidade ?? 0
  const limitePlano = tenant.assinatura?.plano.limiteCreditosAssistenteMes ?? null
  const limite = limiteEfetivoDeCreditos(limitePlano, extrasMes)
  const saldo = estadoDosCreditosAssistente(usado, limite)
  return {
    timezone: tenant.timezone,
    mesRef,
    extrasMes,
    limitePlano,
    ...saldo,
    renovaEm: inicioDoProximoMesCivil(agora, tenant.timezone).toISOString(),
  }
}

export async function consultarCotaDoAssistente(tenantId: string, agora = new Date()) {
  const [saldo, teto] = await Promise.all([
    carregarLimiteEUso(tenantId, agora),
    verificarLimiteMensalIA(tenantId),
  ])
  return {
    ...saldo,
    tetoCusto: teto,
    linkPlano: linkDoPlano(),
  }
}

/**
 * Consome créditos antes de chamar o modelo (n8n). Idempotente por mensagemId.
 * Confirmar/cancelar/desfazer não passam por aqui (D3).
 */
export async function consumirCotaDoAssistente(
  ctx: ContextoAssistente,
  entrada: EntradaCotaAssistente,
  agora = new Date(),
) {
  const peso = pesoDoTipoDeCredito(entrada.tipo)
  const db = prismaDoTenant(ctx.tenantId)
  const teto = await verificarLimiteMensalIA(ctx.tenantId)
  if (!teto.permitido) {
    return {
      permitido: false as const,
      estado: "ESGOTADO" as const,
      usados: 0,
      limite: null as number | null,
      restantes: 0,
      renovaEm: inicioDoProximoMesCivil(agora, ctx.timezone).toISOString(),
      texto: textoTetoCustoIaAtingido(),
      codigo: "TETO_CUSTO_IA",
    }
  }

  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`creditos-assistente:${ctx.tenantId}`}))`

    const existente = await tx.consumoCreditoAssistente.findFirst({
      where: { mensagemId: entrada.mensagemId },
      select: { id: true, creditos: true },
    })
    const tenant = await tx.tenant.findUniqueOrThrow({
      where: { id: ctx.tenantId },
      select: {
        timezone: true,
        assinatura: { select: { plano: { select: { limiteCreditosAssistenteMes: true } } } },
      },
    })
    const mes = intervaloDoMesCivil(agora, tenant.timezone)
    const mesRef = mesCivilNoFuso(agora, tenant.timezone)
    const [consumos, extras] = await Promise.all([
      tx.consumoCreditoAssistente.aggregate({
        where: { createdAt: mes },
        _sum: { creditos: true },
      }),
      tx.creditoExtraAssistente.aggregate({
        where: { mesReferencia: mesRef },
        _sum: { quantidade: true },
      }),
    ])
    const usadoAtual = consumos._sum.creditos ?? 0
    const limite = limiteEfetivoDeCreditos(
      tenant.assinatura?.plano.limiteCreditosAssistenteMes ?? null,
      extras._sum.quantidade ?? 0,
    )
    const renovaEm = inicioDoProximoMesCivil(agora, tenant.timezone).toISOString()

    if (existente) {
      const saldo = estadoDosCreditosAssistente(usadoAtual, limite)
      return {
        permitido: true as const,
        ...saldo,
        usados: saldo.usado,
        renovaEm,
        aviso: saldo.estado === "QUASE_NO_LIMITE" && saldo.limite !== null
          ? textoCotaQuaseNoLimite(saldo.usado, saldo.limite)
          : undefined,
        jaConsumido: true,
      }
    }

    if (limite !== null && usadoAtual + peso > limite) {
      const saldo = estadoDosCreditosAssistente(usadoAtual, limite)
      return {
        permitido: false as const,
        ...saldo,
        usados: saldo.usado,
        renovaEm,
        texto: textoCotaEsgotada(linkDoPlano()),
        codigo: "CREDITOS_ESGOTADOS",
      }
    }

    await tx.consumoCreditoAssistente.create({
      data: {
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        vinculoId: ctx.vinculoId,
        mensagemId: entrada.mensagemId,
        tipo: entrada.tipo,
        creditos: peso,
      },
    })

    const saldo = estadoDosCreditosAssistente(usadoAtual + peso, limite)
    return {
      permitido: true as const,
      ...saldo,
      usados: saldo.usado,
      renovaEm,
      aviso: saldo.estado === "QUASE_NO_LIMITE" && saldo.limite !== null
        ? textoCotaQuaseNoLimite(saldo.usado, saldo.limite)
        : undefined,
      jaConsumido: false,
    }
  })
}

export async function concederCreditosExtrasAssistente(params: {
  tenantId: string
  concedidoPorId: string
  quantidade: number
  motivo: string
  agora?: Date
}) {
  const agora = params.agora ?? new Date()
  if (!Number.isInteger(params.quantidade) || params.quantidade < 1 || params.quantidade > 100_000) {
    throw new ErroDeNegocio(422, "QUANTIDADE_INVALIDA", "Informe uma quantidade inteira entre 1 e 100000.")
  }
  const motivo = params.motivo.trim()
  if (motivo.length < 5 || motivo.length > 240) {
    throw new ErroDeNegocio(422, "MOTIVO_INVALIDO", "Informe um motivo entre 5 e 240 caracteres.")
  }
  const db = prismaDoTenant(params.tenantId)
  const { timezone } = await db.tenant.findUniqueOrThrow({
    where: { id: params.tenantId },
    select: { timezone: true },
  })
  const mesReferencia = mesCivilNoFuso(agora, timezone)
  const registro = await db.$transaction(async (tx) => {
    const criado = await tx.creditoExtraAssistente.create({
      data: {
        tenantId: params.tenantId,
        mesReferencia,
        quantidade: params.quantidade,
        motivo,
        concedidoPorId: params.concedidoPorId,
      },
    })
    await tx.auditLog.create({
      data: {
        tenantId: params.tenantId,
        userId: params.concedidoPorId,
        entidade: "CreditoExtraAssistente",
        entidadeId: criado.id,
        acao: "CONCEDER_CREDITOS_ASSISTENTE",
        depois: { mesReferencia, quantidade: params.quantidade, motivo },
      },
    })
    return criado
  })
  return { id: registro.id, mesReferencia, quantidade: registro.quantidade }
}
