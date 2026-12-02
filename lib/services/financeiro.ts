import { daDataDoBanco, paraDataDoBanco } from "@/lib/domain/datas"
import { calcularMargensFinanceiras, totalizarResumoFinanceiro } from "@/lib/domain/financeiro"
import type { Prisma } from "@/lib/generated/prisma/client"
import type { PeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

function pedidosDoPeriodo(periodo: PeriodoFinanceiro): Prisma.PedidoWhereInput {
  return {
    dataEntrega: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) },
    status: { notIn: ["PENDENTE", "CANCELADO"] },
  }
}

export async function obterResumoFinanceiro(tenantId: string, periodo: PeriodoFinanceiro) {
  const pedidos = await prismaDoTenant(tenantId).pedido.findMany({
    where: pedidosDoPeriodo(periodo),
    select: { totalCentavos: true, pagamentos: { where: { status: "CONFIRMADO" }, select: { valorCentavos: true } } },
  })
  return { periodo, ...totalizarResumoFinanceiro(pedidos) }
}

export async function obterPainelFinanceiro(tenantId: string, periodo: PeriodoFinanceiro) {
  const db = prismaDoTenant(tenantId)
  const [pedidos, config] = await Promise.all([
    db.pedido.findMany({
      where: pedidosDoPeriodo(periodo),
      orderBy: [{ dataEntrega: "desc" }, { numero: "desc" }],
      select: {
        id: true, numero: true, dataEntrega: true, totalCentavos: true, descontoCentavos: true,
        taxaEntregaCentavos: true, custoTotalCentavos: true,
        pagamentos: { where: { status: "CONFIRMADO" }, select: { metodo: true, valorCentavos: true } },
        itens: {
          orderBy: { id: "asc" },
          select: { produtoId: true, nomeSnapshot: true, quantidade: true, totalCentavos: true, custoUnitarioCentavos: true },
        },
      },
    }),
    db.configFinanceira.findUnique({ where: { tenantId }, select: { taxaPixPercent: true, taxaCartaoPercent: true } }),
  ])
  const taxas = { pixPercent: config?.taxaPixPercent.toNumber() ?? 0, cartaoPercent: config?.taxaCartaoPercent.toNumber() ?? 0 }
  const margens = calcularMargensFinanceiras(pedidos, taxas, ({ id, numero, dataEntrega }) => ({ id, numero, dataEntrega: daDataDoBanco(dataEntrega) }))
  return { resumo: { periodo, ...totalizarResumoFinanceiro(pedidos) }, margens: { periodo, ...margens } }
}

export async function obterMargensFinanceiras(tenantId: string, periodo: PeriodoFinanceiro) {
  return (await obterPainelFinanceiro(tenantId, periodo)).margens
}
