/* eslint-disable max-lines -- CMV agrega perdas (#200) e custo realizado (#205) no mesmo serviço */
import {
  AVISO_PERIODO_CURTO,
  AVISO_SEM_COMPRAS,
  AVISO_SEM_PEDIDOS,
  MOTIVO_SEM_ESTOQUE,
  MOTIVO_SEM_MOVIMENTACAO,
  avisoInsumoSemSaidaReal,
  avisoProdutoSemFicha,
  calcularCmvDominio,
  quantidadeConsumidaDaLinha,
  type CompraItemParaVariacao,
  type InsumoParaValoracao,
  type MovimentacaoParaCmv,
  type ResultadoCmvDominio,
} from "@/lib/domain/cmv"
import {
  montarRelatorioDePerdas,
  type MotivoPadraoPerda,
  type RelatorioDePerdas,
} from "@/lib/domain/perda-estoque"
import {
  custosFechamComTolerancia,
  somarConsumoPorCustoUnitario,
} from "@/lib/domain/custo-realizado"
import {
  diasCivisInclusivos,
  intervaloCivilNoFuso,
  paraDataDoBanco,
  type ISODateString,
} from "@/lib/domain/datas"
import type { PeriodoFinanceiro } from "@/lib/schemas/financeiro"
import {
  carregarCatalogoParaCmv,
  explodirTeoricoDoPeriodo,
  soUnicos,
} from "@/lib/services/cmv-catalogo"
import {
  calcularCustoRealizadoDoPeriodo,
  type ResultadoCustoRealizado,
} from "@/lib/services/custo-realizado"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export interface ResultadoCmv {
  periodo: PeriodoFinanceiro
  teorico: { centavos: number; percentualReceita: string | null }
  real: { centavos: number; percentualReceita: string | null } | null
  motivoRealIndisponivel: string | null
  desvioCentavos: number | null
  desvioPercentualReceita: string | null
  receitaBaseCentavos: number
  comprasRecebidasCentavos: number
  mensagemCompras: string | null
  causas: ResultadoCmvDominio["causas"] | null
  /** Relatório de desperdício (#200); null se CMV real indisponível ou papel sem custo. */
  perdas: RelatorioDePerdas | null
  /** Custo/margem realizados por ordem e produto (#205). */
  custoRealizado: ResultadoCustoRealizado | null
  /** Soma das ordens (c_i do CMV) fecha com o CMV real (±1¢), incluindo residual sem ordem. */
  fechaComCmvReal: boolean | null
  porInsumo: ResultadoCmvDominio["porInsumo"]
  avisos: string[]
  estoqueAtivo: boolean
}

function respostaSemReal(
  periodo: PeriodoFinanceiro,
  cmvTeoricoCentavos: number,
  receitaBaseCentavos: number,
  motivo: string,
  comprasRecebidasCentavos: number,
  mensagemCompras: string,
  avisos: string[],
  estoqueAtivo: boolean,
): ResultadoCmv {
  const parcial = calcularCmvDominio({
    cmvTeoricoCentavos,
    receitaBaseCentavos,
    insumos: [],
    movimentacoes: [],
  })
  return {
    periodo,
    teorico: { centavos: cmvTeoricoCentavos, percentualReceita: parcial.cmvTeoricoPercentual },
    real: null,
    motivoRealIndisponivel: motivo,
    desvioCentavos: null,
    desvioPercentualReceita: null,
    receitaBaseCentavos,
    comprasRecebidasCentavos,
    mensagemCompras,
    causas: null,
    perdas: null,
    custoRealizado: null,
    fechaComCmvReal: null,
    porInsumo: [],
    avisos,
    estoqueAtivo,
  }
}

/** RF-908: CMV real × teórico no período do tenant. */
export async function calcularCmv(
  tenantId: string,
  periodo: PeriodoFinanceiro,
): Promise<ResultadoCmv> {
  const db = prismaDoTenant(tenantId)
  const tenant = await db.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: {
      timezone: true,
      modulos: { where: { modulo: "ESTOQUE", ativo: true }, select: { id: true } },
    },
  })
  const timezone = tenant.timezone || "America/Sao_Paulo"
  const estoqueAtivo = tenant.modulos.length > 0
  const intervalo = intervaloCivilNoFuso(
    periodo.de as ISODateString,
    periodo.ate as ISODateString,
    timezone,
  )
  const avisos: string[] = []
  if (diasCivisInclusivos(periodo.de as ISODateString, periodo.ate as ISODateString) < 7) {
    avisos.push(AVISO_PERIODO_CURTO)
  }

  const pedidos = await db.pedido.findMany({
    where: {
      dataEntrega: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) },
      status: { notIn: ["PENDENTE", "CANCELADO"] },
    },
    select: {
      totalCentavos: true,
      taxaEntregaCentavos: true,
      custoDiretoCentavos: true,
      itens: {
        select: {
          produtoId: true,
          nomeSnapshot: true,
          quantidade: true,
          custoDiretoUnitarioCentavos: true,
        },
      },
    },
  })

  let cmvTeoricoCentavos = 0
  let receitaBaseCentavos = 0
  const qtdePorProduto = new Map<string, number>()
  const produtosSemFicha = new Set<string>()
  for (const pedido of pedidos) {
    cmvTeoricoCentavos += pedido.custoDiretoCentavos
    receitaBaseCentavos += pedido.totalCentavos - pedido.taxaEntregaCentavos
    for (const item of pedido.itens) {
      qtdePorProduto.set(item.produtoId, (qtdePorProduto.get(item.produtoId) ?? 0) + item.quantidade)
      if (item.custoDiretoUnitarioCentavos === 0) produtosSemFicha.add(item.nomeSnapshot)
    }
  }
  if (pedidos.length === 0) avisos.push(AVISO_SEM_PEDIDOS)
  for (const nome of [...produtosSemFicha].sort((a, b) => a.localeCompare(b, "pt-BR"))) {
    avisos.push(avisoProdutoSemFicha(nome))
  }

  const compras = await db.compra.findMany({
    where: {
      status: { in: ["RECEBIDA", "DIVERGENTE"] },
      data: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) },
    },
    select: {
      totalRecebidoCentavos: true,
      itens: {
        select: {
          insumoId: true,
          quantidadeRecebida: true,
          precoRecebidoCentavos: true,
          insumo: { select: { nome: true } },
        },
      },
    },
  })
  const comprasRecebidasCentavos = compras.reduce((s, c) => s + (c.totalRecebidoCentavos ?? 0), 0)
  const mensagemCompras =
    comprasRecebidasCentavos === 0
      ? AVISO_SEM_COMPRAS
      : "Compras recebidas no período: baseado em compras registradas."
  const comprasItens: CompraItemParaVariacao[] = []
  for (const compra of compras) {
    for (const item of compra.itens) {
      if (item.quantidadeRecebida === null || item.precoRecebidoCentavos === null) continue
      comprasItens.push({
        insumoId: item.insumoId,
        nome: item.insumo.nome,
        quantidadeRecebida: item.quantidadeRecebida,
        precoRecebidoCentavos: item.precoRecebidoCentavos,
      })
    }
  }

  if (!estoqueAtivo) {
    return respostaSemReal(
      periodo, cmvTeoricoCentavos, receitaBaseCentavos, MOTIVO_SEM_ESTOQUE,
      comprasRecebidasCentavos, mensagemCompras, avisos, false,
    )
  }

  const movimentacoesDb = await db.movimentacaoEstoque.findMany({
    where: {
      tipoItem: "INSUMO",
      createdAt: { gte: intervalo.gte, lt: intervalo.lt },
      tipo: { in: ["PRODUCAO", "SAIDA", "PERDA", "AJUSTE"] },
    },
    select: {
      insumoId: true,
      tipoItem: true,
      tipo: true,
      saldoAnterior: true,
      saldoAtual: true,
      motivoPadrao: true,
      loteId: true,
      ordemProducaoId: true,
    },
  })
  const movimentacoes: MovimentacaoParaCmv[] = movimentacoesDb.map((m) => ({
    insumoId: m.insumoId,
    tipoItem: m.tipoItem,
    tipo: m.tipo,
    saldoAnterior: m.saldoAnterior,
    saldoAtual: m.saldoAtual,
  }))
  const temSaida = movimentacoes.some((m) => {
    return Number(m.saldoAtual.toString()) < Number(m.saldoAnterior.toString())
  })
  if (!temSaida) {
    return respostaSemReal(
      periodo, cmvTeoricoCentavos, receitaBaseCentavos, MOTIVO_SEM_MOVIMENTACAO,
      comprasRecebidasCentavos, mensagemCompras, avisos, true,
    )
  }

  const catalogo = await carregarCatalogoParaCmv(db, [...qtdePorProduto.keys()])
  const qTeorica = explodirTeoricoDoPeriodo(qtdePorProduto, catalogo)
  const idsInsumos = soUnicos([
    ...qTeorica.keys(),
    ...movimentacoes.map((m) => m.insumoId),
    ...comprasItens.map((c) => c.insumoId),
  ])
  const insumosDb = await db.insumo.findMany({
    where: { id: { in: idsInsumos } },
    select: {
      id: true,
      nome: true,
      unidadeBase: true,
      custoPorUnidadeBaseCentavos: true,
      precosHistorico: {
        where: { registradoEm: { lte: intervalo.lt } },
        orderBy: { registradoEm: "desc" },
        take: 1,
        select: { custoPorUnidadeBaseCentavos: true },
      },
    },
  })
  const insumos: InsumoParaValoracao[] = insumosDb.map((i) => ({
    insumoId: i.id,
    nome: i.nome,
    unidadeBase: i.unidadeBase,
    custoBaseCentavos: i.precosHistorico[0]?.custoPorUnidadeBaseCentavos ?? i.custoPorUnidadeBaseCentavos,
    quantidadeTeorica: qTeorica.get(i.id) ?? 0,
    quantidadeReal: 0,
  }))
  for (const [id, q] of qTeorica) {
    if (insumos.some((i) => i.insumoId === id)) continue
    const cat = catalogo.insumos.get(id)
    insumos.push({
      insumoId: id,
      nome: cat?.nome ?? id,
      unidadeBase: cat?.unidadeBase ?? "",
      custoBaseCentavos: 0,
      quantidadeTeorica: q,
      quantidadeReal: 0,
    })
  }

  const resultado = calcularCmvDominio({
    cmvTeoricoCentavos,
    receitaBaseCentavos,
    insumos,
    movimentacoes,
    comprasItens,
  })
  for (const linha of resultado.porInsumo) {
    if (linha.quantidadeTeorica > 0 && linha.quantidadeReal === 0) {
      avisos.push(avisoInsumoSemSaidaReal(linha.nome))
    }
  }

  const nomes = new Map(insumos.map((i) => [i.insumoId, i.nome]))
  const linhasPerda = movimentacoesDb
    .filter((m) => m.tipo === "PERDA" && m.insumoId)
    .map((m) => {
      const quantidade = quantidadeConsumidaDaLinha({
        insumoId: m.insumoId,
        tipoItem: m.tipoItem,
        tipo: m.tipo,
        saldoAnterior: m.saldoAnterior,
        saldoAtual: m.saldoAtual,
      })
      return {
        insumoId: m.insumoId!,
        nome: nomes.get(m.insumoId!) ?? m.insumoId!,
        quantidade,
        custoUnitarioCentavos: resultado.custosUnitarios[m.insumoId!] ?? "0",
        motivoPadrao: (m.motivoPadrao as MotivoPadraoPerda | null) ?? null,
      }
    })
    .filter((l) => Number(l.quantidade.toString()) > 0)

  const custoRealizado = await calcularCustoRealizadoDoPeriodo(tenantId, periodo)
  const custosCi = new Map(
    Object.entries(resultado.custosUnitarios).map(([id, c]) => [id, c] as const),
  )
  const movsParaFecha = movimentacoesDb
    .filter((m): m is typeof m & { insumoId: string } => m.insumoId !== null)
    .map((m) => ({
      ordemProducaoId: m.ordemProducaoId,
      insumoId: m.insumoId,
      tipo: m.tipo as "PRODUCAO" | "PERDA" | "AJUSTE" | "SAIDA",
      saldoAnterior: m.saldoAnterior,
      saldoAtual: m.saldoAtual,
      loteId: m.loteId,
    }))
  // Aceite #205: consumo das ordens + residual sem ordem, no mesmo c_i, fecha com o CMV real (±1¢).
  const somaOrdensCi = somarConsumoPorCustoUnitario(movsParaFecha, custosCi, true)
  const residualCi = somarConsumoPorCustoUnitario(
    movsParaFecha.filter((m) => !m.ordemProducaoId),
    custosCi,
    false,
  )
  const fechaComCmvReal = custosFechamComTolerancia(somaOrdensCi + residualCi, resultado.cmvRealCentavos)

  return {
    periodo,
    teorico: { centavos: resultado.cmvTeoricoCentavos, percentualReceita: resultado.cmvTeoricoPercentual },
    real: { centavos: resultado.cmvRealCentavos, percentualReceita: resultado.cmvRealPercentual },
    motivoRealIndisponivel: null,
    desvioCentavos: resultado.desvioCentavos,
    desvioPercentualReceita: resultado.desvioPercentualReceita,
    receitaBaseCentavos,
    comprasRecebidasCentavos,
    mensagemCompras,
    causas: resultado.causas,
    perdas: montarRelatorioDePerdas(linhasPerda, comprasRecebidasCentavos),
    custoRealizado,
    fechaComCmvReal,
    porInsumo: resultado.porInsumo,
    avisos,
    estoqueAtivo,
  }
}
