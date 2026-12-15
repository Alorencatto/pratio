/**
 * Custo/margem realizados por ordem e produto (#205).
 * Valoração: lote (CompraItem) ou cadastro. A soma das ordens + saídas sem ordem
 * fecha com o total valorizado no mesmo critério (±1¢).
 */

import {
  LIMIAR_DESVIO_RENDIMENTO_PADRAO,
  desvioPercentualDoRendimento,
} from "@/lib/domain/rendimento-real"
import {
  agregarCustoRealizadoPorOrdem,
  agregarMargemRealizadaPorProduto,
  custoUnitarioDoLote,
  custosFechamComTolerancia,
  somarCustoDasMovimentacoes,
  somarCustosRealizados,
  type CustoRealizadoDaOrdem,
  type MargemRealizadaDoProduto,
  type MovimentacaoParaCustoRealizado,
} from "@/lib/domain/custo-realizado"
import {
  intervaloCivilNoFuso,
  paraDataDoBanco,
  type ISODateString,
} from "@/lib/domain/datas"
import type { PeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export type ResultadoCustoRealizado = {
  porOrdem: CustoRealizadoDaOrdem[]
  porProduto: MargemRealizadaDoProduto[]
  somaOrdensCentavos: number
  totalValorizadoCentavos: number
  residualSemOrdemCentavos: number
  fechaComTotal: boolean
}

async function carregarLotesComCusto(
  db: ReturnType<typeof prismaDoTenant>,
  loteIds: string[],
): Promise<Map<string, number | null>> {
  if (loteIds.length === 0) return new Map()
  const lotes = await db.loteEstoque.findMany({
    where: { id: { in: loteIds } },
    select: {
      id: true,
      compraItem: {
        select: {
          quantidade: true,
          precoTotalCentavos: true,
          quantidadeRecebida: true,
          precoRecebidoCentavos: true,
        },
      },
    },
  })
  const mapa = new Map<string, number | null>()
  for (const lote of lotes) {
    if (!lote.compraItem) {
      mapa.set(lote.id, null)
      continue
    }
    mapa.set(
      lote.id,
      custoUnitarioDoLote({
        quantidade: lote.compraItem.quantidade,
        precoTotalCentavos: lote.compraItem.precoTotalCentavos,
        quantidadeRecebida: lote.compraItem.quantidadeRecebida,
        precoRecebidoCentavos: lote.compraItem.precoRecebidoCentavos,
      }),
    )
  }
  return mapa
}

export async function calcularCustoRealizadoDoPeriodo(
  tenantId: string,
  periodo: PeriodoFinanceiro,
): Promise<ResultadoCustoRealizado> {
  const db = prismaDoTenant(tenantId)
  const tenant = await db.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: { timezone: true },
  })
  const timezone = tenant.timezone || "America/Sao_Paulo"
  const intervalo = intervaloCivilNoFuso(
    periodo.de as ISODateString,
    periodo.ate as ISODateString,
    timezone,
  )

  const movimentacoesDb = await db.movimentacaoEstoque.findMany({
    where: {
      tipoItem: "INSUMO",
      createdAt: { gte: intervalo.gte, lt: intervalo.lt },
      tipo: { in: ["PRODUCAO", "SAIDA", "PERDA", "AJUSTE"] },
      insumoId: { not: null },
    },
    select: {
      insumoId: true,
      tipo: true,
      saldoAnterior: true,
      saldoAtual: true,
      loteId: true,
      ordemProducaoId: true,
    },
  })

  const movimentacoes: MovimentacaoParaCustoRealizado[] = movimentacoesDb
    .filter((m): m is typeof m & { insumoId: string } => m.insumoId !== null)
    .map((m) => ({
      ordemProducaoId: m.ordemProducaoId,
      insumoId: m.insumoId,
      tipo: m.tipo as MovimentacaoParaCustoRealizado["tipo"],
      saldoAnterior: m.saldoAnterior,
      saldoAtual: m.saldoAtual,
      loteId: m.loteId,
    }))

  const loteIds = [...new Set(movimentacoes.map((m) => m.loteId).filter((id): id is string => !!id))]
  const insumoIds = [...new Set(movimentacoes.map((m) => m.insumoId))]
  const ordemIds = [...new Set(movimentacoes.map((m) => m.ordemProducaoId).filter((id): id is string => !!id))]

  const [lotes, insumos, itensOrdem, rendimentos, config] = await Promise.all([
    carregarLotesComCusto(db, loteIds),
    db.insumo.findMany({
      where: { id: { in: insumoIds } },
      select: { id: true, custoPorUnidadeBaseCentavos: true },
    }),
    ordemIds.length === 0
      ? Promise.resolve([])
      : db.ordemProducaoItem.findMany({
          where: { ordemProducaoId: { in: ordemIds }, qtdeProduzida: { gt: 0 } },
          select: {
            ordemProducaoId: true,
            produtoId: true,
            qtdeProduzida: true,
            produto: {
              select: {
                nome: true,
                precoVendaCentavos: true,
                custoDiretoCentavos: true,
              },
            },
          },
        }),
    ordemIds.length === 0
      ? Promise.resolve([])
      : db.rendimentoRegistrado.findMany({
          where: {
            ordemProducaoId: { in: ordemIds },
            data: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) },
          },
          select: { ordemProducaoId: true, qtdeEsperada: true, qtdeReal: true },
        }),
    db.configFinanceira.findUnique({
      where: { tenantId },
      select: { taxaPixPercent: true, taxaCartaoPercent: true, impostoPercent: true },
    }),
  ])

  const cadastro = new Map(
    insumos.map((i) => [i.id, i.custoPorUnidadeBaseCentavos] as const),
  )

  const planejadoPorOrdem = new Map<string, number>()
  const itensParaMargem = itensOrdem.map((item) => {
    const custoUnit = Number(item.produto.custoDiretoCentavos.toString())
    const planejado = custoUnit * item.qtdeProduzida
    planejadoPorOrdem.set(
      item.ordemProducaoId,
      (planejadoPorOrdem.get(item.ordemProducaoId) ?? 0) + planejado,
    )
    return {
      ordemProducaoId: item.ordemProducaoId,
      produtoId: item.produtoId,
      nome: item.produto.nome,
      quantidadeProduzida: item.qtdeProduzida,
      custoPlanejadoUnitarioCentavos: custoUnit,
      precoVendaCentavos: item.produto.precoVendaCentavos,
    }
  })

  const rendimentosComDesvio = new Set<string>()
  for (const r of rendimentos) {
    if (!r.ordemProducaoId) continue
    const esperado = Number(r.qtdeEsperada.toString())
    const real = Number(r.qtdeReal.toString())
    if (Math.abs(desvioPercentualDoRendimento(real, esperado)) >= LIMIAR_DESVIO_RENDIMENTO_PADRAO) {
      rendimentosComDesvio.add(r.ordemProducaoId)
    }
  }

  const porOrdem = agregarCustoRealizadoPorOrdem(
    movimentacoes,
    lotes,
    cadastro,
    planejadoPorOrdem,
    { rendimentosComDesvio },
  )

  const taxa = Math.max(
    config?.taxaPixPercent?.toNumber() ?? 0,
    config?.taxaCartaoPercent?.toNumber() ?? 0,
  )
  const imposto = config?.impostoPercent?.toNumber() ?? 0
  const porProduto = agregarMargemRealizadaPorProduto(itensParaMargem, porOrdem, taxa, imposto)

  const total = somarCustoDasMovimentacoes(movimentacoes, lotes, cadastro)
  const somaOrdens = somarCustosRealizados(porOrdem)
  const residual = total.totalCentavos - somaOrdens

  return {
    porOrdem,
    porProduto,
    somaOrdensCentavos: somaOrdens,
    totalValorizadoCentavos: total.totalCentavos,
    residualSemOrdemCentavos: residual,
    // Verdadeiro quando só há consumo ligado a ordem (soma das ordens = total por lote).
    fechaComTotal: custosFechamComTolerancia(somaOrdens, total.totalCentavos),
  }
}

/** Margens realizadas recentes para a lista de produtos (últimos 30 dias civis). */
export async function margensRealizadasPorProdutoIds(
  tenantId: string,
  produtoIds: string[],
  periodo: PeriodoFinanceiro,
): Promise<Map<string, Pick<MargemRealizadaDoProduto, "margemRealizadaPercent" | "margemPlanejadaPercent" | "usouCustoCadastro" | "causas">>> {
  if (produtoIds.length === 0) return new Map()
  const resultado = await calcularCustoRealizadoDoPeriodo(tenantId, periodo)
  const mapa = new Map<string, Pick<MargemRealizadaDoProduto, "margemRealizadaPercent" | "margemPlanejadaPercent" | "usouCustoCadastro" | "causas">>()
  for (const p of resultado.porProduto) {
    if (!produtoIds.includes(p.produtoId)) continue
    mapa.set(p.produtoId, {
      margemRealizadaPercent: p.margemRealizadaPercent,
      margemPlanejadaPercent: p.margemPlanejadaPercent,
      usouCustoCadastro: p.usouCustoCadastro,
      causas: p.causas,
    })
  }
  return mapa
}
