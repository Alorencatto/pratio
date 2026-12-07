import { daDataDoBanco, paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import { calcularFechamento, ratearCustoIndiretoNoPeriodo } from "@/lib/domain/fechamento"
import { calcularMargensFinanceiras, totalizarResumoFinanceiro } from "@/lib/domain/financeiro"
import { taxasDePagamento } from "@/lib/domain/pedido"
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
  const db = prismaDoTenant(tenantId)
  const [pedidos, pagamentosPacote] = await Promise.all([
    db.pedido.findMany({
      where: pedidosDoPeriodo(periodo),
      select: { totalCentavos: true, pagamentos: { where: { status: "CONFIRMADO" }, select: { valorCentavos: true } } },
    }),
    db.pagamentoPacote.findMany({
      where: {
        status: "CONFIRMADO",
        pagoEm: {
          gte: paraDataDoBanco(periodo.de),
          // pagoEm é instante; limita pelo fim do dia civil em UTC do período.
          lt: new Date(paraDataDoBanco(periodo.ate).getTime() + 24 * 60 * 60 * 1000),
        },
      },
      select: { valorCentavos: true },
    }),
  ])
  const recebidoAntecipadoPacotesCentavos = pagamentosPacote.reduce((s, p) => s + p.valorCentavos, 0)
  return { periodo, ...totalizarResumoFinanceiro(pedidos), recebidoAntecipadoPacotesCentavos }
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
  const resumoBase = await obterResumoFinanceiro(tenantId, periodo)
  return { resumo: resumoBase, margens: { periodo, ...margens } }
}

export async function obterMargensFinanceiras(tenantId: string, periodo: PeriodoFinanceiro) {
  return (await obterPainelFinanceiro(tenantId, periodo)).margens
}

/** RF-906: fechamento do período sem dupla contagem (custo direto + indiretos reais). */
export async function obterFechamentoFinanceiro(tenantId: string, periodo: PeriodoFinanceiro) {
  const db = prismaDoTenant(tenantId)
  const [pedidos, config, valores] = await Promise.all([
    db.pedido.findMany({
      where: pedidosDoPeriodo(periodo),
      select: {
        totalCentavos: true,
        taxaEntregaCentavos: true,
        custoDiretoCentavos: true,
        pagamentos: { where: { status: "CONFIRMADO" }, select: { metodo: true, valorCentavos: true } },
      },
    }),
    db.configFinanceira.findUnique({ where: { tenantId }, select: { taxaPixPercent: true, taxaCartaoPercent: true } }),
    db.custoIndiretoValor.findMany({
      where: {
        vigenteDesde: { lte: paraDataDoBanco(periodo.ate) },
        OR: [{ vigenteAte: null }, { vigenteAte: { gte: paraDataDoBanco(periodo.de) } }],
        custoIndireto: { ativo: true },
      },
      select: {
        valorMensalCentavos: true,
        vigenteDesde: true,
        vigenteAte: true,
        custoIndireto: { select: { id: true, nome: true, categoria: true } },
      },
    }),
  ])

  const taxas = { pixPercent: config?.taxaPixPercent.toNumber() ?? 0, cartaoPercent: config?.taxaCartaoPercent.toNumber() ?? 0 }
  let receitaLiquidaCentavos = 0
  let custoDiretoCentavos = 0
  for (const pedido of pedidos) {
    const taxasCentavos = taxasDePagamento(pedido.pagamentos, taxas)
    receitaLiquidaCentavos += pedido.totalCentavos - pedido.taxaEntregaCentavos - taxasCentavos
    custoDiretoCentavos += pedido.custoDiretoCentavos
  }

  const porCategoria = new Map<string, { categoria: string; totalCentavos: number; itens: { id: string; nome: string; centavos: number }[] }>()
  let custosIndiretosCentavos = 0
  for (const valor of valores) {
    const centavos = ratearCustoIndiretoNoPeriodo({
      valorMensalCentavos: valor.valorMensalCentavos,
      vigenteDesde: daDataDoBanco(valor.vigenteDesde),
      vigenteAte: valor.vigenteAte ? daDataDoBanco(valor.vigenteAte) : null,
      periodo: { de: periodo.de as ISODateString, ate: periodo.ate as ISODateString },
    })
    if (centavos <= 0) continue
    custosIndiretosCentavos += centavos
    const chave = valor.custoIndireto.categoria
    const grupo = porCategoria.get(chave) ?? { categoria: chave, totalCentavos: 0, itens: [] }
    grupo.totalCentavos += centavos
    grupo.itens.push({ id: valor.custoIndireto.id, nome: valor.custoIndireto.nome, centavos })
    porCategoria.set(chave, grupo)
  }

  const fechamento = calcularFechamento({ receitaLiquidaCentavos, custoDiretoCentavos, custosIndiretosCentavos })
  return {
    periodo,
    ...fechamento,
    custosIndiretosPorCategoria: [...porCategoria.values()].sort((a, b) => a.categoria.localeCompare(b.categoria, "pt-BR")),
    semCustosIndiretos: custosIndiretosCentavos === 0,
  }
}
