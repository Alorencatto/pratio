import { addDays } from "date-fns"

import { cancelarAssinaturaAsaas, criarAssinaturaAsaas, criarClienteAsaas, atualizarAssinaturaAsaas, ErroAsaas } from "@/lib/integrations/asaas"
import { conflito } from "@/lib/http/erros"
import { consultarUsoDoPlano } from "@/lib/services/uso-do-plano"
import { resolverTrial } from "@/lib/services/resolver-trial"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const SELECAO_ASSINATURA = {
  id: true, status: true, inicioEm: true, proximaCobrancaEm: true, canceladaEm: true,
  gateway: true, gatewayClienteId: true, gatewayAssinaturaId: true, inadimplenteDesdeEm: true, suspenderEm: true,
  limitePedidosMesOverride: true, limiteProdutosOverride: true, limiteMembrosOverride: true,
  plano: {
    select: {
      codigo: true,
      nome: true,
      limitePedidosMes: true,
      limiteProdutos: true,
      limiteMembros: true,
      limiteCreditosAssistenteMes: true,
      modulosIncluidos: true,
    },
  },
} as const

export async function obterAssinaturaSaas(tenantId: string, agora = new Date()) {
  return prismaDoTenant(tenantId).$transaction(async (tx) => {
    const trialAteEm = await resolverTrial(tx, tenantId, agora)
    const assinatura = await tx.assinaturaSaas.findUnique({ where: { tenantId }, select: SELECAO_ASSINATURA })
    const { timezone } = await tx.tenant.findUniqueOrThrow({ where: { id: tenantId }, select: { timezone: true } })
    const uso = assinatura
      ? await consultarUsoDoPlano(tx, timezone, agora, assinatura.plano, assinatura)
      : null
    return { assinatura, trialAteEm: assinatura?.status === "TRIAL" ? trialAteEm : null, uso, timezone }
  })
}

const PLANO_COMERCIAL = "essencial"
const DIAS_DE_CARENCIA = 3

function dataAsaas(agora: Date): string {
  return agora.toISOString().slice(0, 10)
}

function erroDeCobranca(erro: unknown): never {
  if (erro instanceof ErroAsaas) {
    if (erro.status === 503) throw conflito("COBRANCA_NAO_CONFIGURADA", erro.message)
    throw conflito("COBRANCA_NAO_ACEITA", erro.message)
  }
  throw erro
}

/** RF-006: cria ou atualiza a assinatura comercial. O Pro não é vendido enquanto seus módulos F2 não estão completos. */
export async function trocarPlanoSaas(tenantId: string, codigo: string, agora = new Date()) {
  if (codigo !== PLANO_COMERCIAL) throw conflito("PLANO_NAO_DISPONIVEL", "Neste momento, o plano disponível para contratação é o Essencial.")

  const db = prismaDoTenant(tenantId)
  try {
    return await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`assinatura-saas:${tenantId}`}))`
      const tenant = await tx.tenant.findUniqueOrThrow({
        where: { id: tenantId },
        select: { nome: true, email: true, status: true, assinatura: { select: { ...SELECAO_ASSINATURA, planoId: true } }, membros: { where: { papel: "DONO", ativo: true }, take: 1, select: { user: { select: { nome: true, email: true } } } } },
      })
      if (tenant.status === "SUSPENSO" || tenant.status === "CANCELADO") throw conflito("NEGOCIO_INDISPONIVEL", "O negócio está indisponível para contratar um plano.")
      const plano = await tx.planoSaas.findUnique({ where: { codigo: PLANO_COMERCIAL, ativo: true } })
      if (!plano) throw conflito("PLANO_INDISPONIVEL", "O plano Essencial não está disponível.")
      const atual = tenant.assinatura
      if (atual?.status === "ATIVA" && atual.planoId === plano.id) return atual

      const dono = tenant.membros[0]?.user
      if (!dono) throw conflito("DONO_INDISPONIVEL", "Não foi possível localizar o responsável pelo negócio.")
      let gatewayClienteId = atual?.gatewayClienteId ?? null
      if (!gatewayClienteId) {
        const cliente = await criarClienteAsaas({ nome: dono.nome || tenant.nome, email: dono.email, referencia: tenantId })
        gatewayClienteId = cliente.id
      }

      let gatewayAssinaturaId = atual?.gatewayAssinaturaId ?? null
      let proximaCobrancaEm: Date | null = atual?.proximaCobrancaEm ?? addDays(agora, 1)
      if (gatewayAssinaturaId) {
        const gateway = await atualizarAssinaturaAsaas(gatewayAssinaturaId, { valorCentavos: plano.precoMensalCentavos, descricao: `Pratio · ${plano.nome}` })
        proximaCobrancaEm = gateway.nextDueDate ? new Date(`${gateway.nextDueDate}T12:00:00.000Z`) : proximaCobrancaEm
      } else {
        const gateway = await criarAssinaturaAsaas({ clienteId: gatewayClienteId, valorCentavos: plano.precoMensalCentavos, vencimento: dataAsaas(proximaCobrancaEm), descricao: `Pratio · ${plano.nome}` })
        gatewayAssinaturaId = gateway.id
        proximaCobrancaEm = gateway.nextDueDate ? new Date(`${gateway.nextDueDate}T12:00:00.000Z`) : proximaCobrancaEm
      }

      const assinatura = await tx.assinaturaSaas.upsert({
        where: { tenantId },
        create: { tenantId, planoId: plano.id, status: "ATIVA", gateway: "asaas", gatewayClienteId, gatewayAssinaturaId, inicioEm: agora, proximaCobrancaEm, inadimplenteDesdeEm: null, suspenderEm: null },
        update: { planoId: plano.id, status: "ATIVA", gateway: "asaas", gatewayClienteId, gatewayAssinaturaId, inicioEm: atual?.inicioEm ?? agora, proximaCobrancaEm, canceladaEm: null, inadimplenteDesdeEm: null, suspenderEm: null },
        select: SELECAO_ASSINATURA,
      })
      await tx.tenant.update({ where: { id: tenantId }, data: { status: "ATIVO", trialAteEm: null } })
      await tx.auditLog.create({ data: { tenantId, entidade: "AssinaturaSaas", entidadeId: assinatura.id, acao: "TROCAR_PLANO", antes: atual ? { status: atual.status, plano: atual.plano.codigo } : undefined, depois: { status: "ATIVA", plano: plano.codigo, gateway: "asaas", valorMensalCentavos: plano.precoMensalCentavos } } })
      return assinatura
    })
  } catch (erro) {
    return erroDeCobranca(erro)
  }
}

/** RF-006: cancela cobranças futuras e volta ao Grátis sem apagar dados. */
export async function cancelarPlanoSaas(tenantId: string, agora = new Date()) {
  const db = prismaDoTenant(tenantId)
  try {
    return await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`assinatura-saas:${tenantId}`}))`
      const atual = await tx.assinaturaSaas.findUnique({ where: { tenantId }, select: { ...SELECAO_ASSINATURA, planoId: true } })
      if (!atual) throw conflito("ASSINATURA_NAO_ENCONTRADA", "Este negócio ainda não tem uma assinatura.")
      if (atual.gateway === "asaas" && atual.gatewayAssinaturaId && atual.status !== "CANCELADA") await cancelarAssinaturaAsaas(atual.gatewayAssinaturaId)
      const gratis = await tx.planoSaas.findUnique({ where: { codigo: "gratis" }, select: { id: true } })
      if (!gratis) throw conflito("PLANO_GRATIS_INDISPONIVEL", "O plano Grátis precisa estar cadastrado.")
      const assinatura = await tx.assinaturaSaas.update({ where: { tenantId }, data: { planoId: gratis.id, status: "CANCELADA", canceladaEm: agora, proximaCobrancaEm: null, inadimplenteDesdeEm: null, suspenderEm: null }, select: SELECAO_ASSINATURA })
      await tx.auditLog.create({ data: { tenantId, entidade: "AssinaturaSaas", entidadeId: assinatura.id, acao: "CANCELAR_PLANO", antes: { status: atual.status, plano: atual.plano.codigo }, depois: { status: "CANCELADA", plano: "gratis" } } })
      return assinatura
    })
  } catch (erro) {
    return erroDeCobranca(erro)
  }
}

export { DIAS_DE_CARENCIA }
