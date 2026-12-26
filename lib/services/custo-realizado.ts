import { z } from "zod"

import {
  quantidadeConsumidaDaLinha,
  type TipoConsumoReal,
} from "@/lib/domain/cmv"
import {
  custoUnitarioDoLote,
  type LinhaConsumoRealizado,
  type OrdemParaCusto,
  type ResultadoCustoRealizado,
} from "@/lib/domain/custo-realizado"
import { calcularCustosRealizados, fechaComTotal } from "@/lib/domain/custo-realizado-calculo"
import {
  daDataDoBanco,
  hojeNoFuso,
  intervaloCivilNoFuso,
  paraDataDoBanco,
  type ISODateString,
} from "@/lib/domain/datas"
import type { PeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { obterConfigFinanceira } from "@/lib/services/config-financeira"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const esquemaConsumo = z.array(z.object({
  insumoId: z.string(),
  quantidade: z.string(),
}))

export interface ResultadoCustoRealizadoDoPeriodo extends ResultadoCustoRealizado {
  fechaComCmvReal: boolean
  periodoListaProdutos: PeriodoFinanceiro
}

function n(valor: { toNumber(): number } | number): number {
  return typeof valor === "number" ? valor : valor.toNumber()
}

function ehConsumo(tipo: string): tipo is TipoConsumoReal {
  return tipo === "PRODUCAO" || tipo === "SAIDA" || tipo === "PERDA" || tipo === "AJUSTE"
}

/** Carrega movimentos, lotes e ordens do período e calcula o custo realizado (#205). */
export async function calcularCustoRealizadoDoPeriodo(
  tenantId: string,
  periodo: PeriodoFinanceiro,
  timezone: string,
): Promise<ResultadoCustoRealizadoDoPeriodo> {
  const db = prismaDoTenant(tenantId)
  const intervalo = intervaloCivilNoFuso(periodo.de, periodo.ate, timezone)
  const config = await obterConfigFinanceira(tenantId)
  const taxa = Math.max(config.taxaPixPercent, config.taxaCartaoPercent)

  const movimentos = await db.movimentacaoEstoque.findMany({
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
      ordemProducaoId: true,
      loteId: true,
      createdAt: true,
    },
  })

  const loteIds = [...new Set(movimentos.map((m) => m.loteId).filter((id): id is string => Boolean(id)))]
  const lotes = loteIds.length === 0 ? [] : await db.loteEstoque.findMany({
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
  const lotePorId = new Map(lotes.map((l) => [l.id, l]))

  const insumoIds = [...new Set(movimentos.map((m) => m.insumoId).filter((id): id is string => Boolean(id)))]
  const insumos = insumoIds.length === 0 ? [] : await db.insumo.findMany({
    where: { id: { in: insumoIds } },
    select: { id: true, custoPorUnidadeBaseCentavos: true },
  })
  const custoCadastrado = new Map(insumos.map((i) => [i.id, i.custoPorUnidadeBaseCentavos]))

  const linhas: LinhaConsumoRealizado[] = []
  for (const mov of movimentos) {
    if (!mov.insumoId || !ehConsumo(mov.tipo)) continue
    const quantidade = quantidadeConsumidaDaLinha({
      insumoId: mov.insumoId,
      tipoItem: mov.tipoItem,
      tipo: mov.tipo,
      saldoAnterior: mov.saldoAnterior,
      saldoAtual: mov.saldoAtual,
    })
    if (quantidade.isZero()) continue
    const cadastrado = custoCadastrado.get(mov.insumoId) ?? 0
    const lote = mov.loteId ? lotePorId.get(mov.loteId) : undefined
    const custo = custoUnitarioDoLote(lote?.compraItem ?? null, cadastrado)
    linhas.push({
      ordemProducaoId: mov.ordemProducaoId,
      dataCivil: hojeNoFuso(timezone, mov.createdAt),
      insumoId: mov.insumoId,
      tipo: mov.tipo,
      quantidade,
      custoUnitarioCentavos: custo.custoUnitarioCentavos,
      custoCadastradoCentavos: cadastrado,
      usouCustoCadastrado: custo.usouCustoCadastrado,
    })
  }

  const ordemIds = [...new Set(linhas.map((l) => l.ordemProducaoId).filter((id): id is string => Boolean(id)))]
  const ordensDb = await db.ordemProducao.findMany({
    where: {
      OR: [
        { data: { gte: paraDataDoBanco(periodo.de), lte: paraDataDoBanco(periodo.ate) } },
        ...(ordemIds.length > 0 ? [{ id: { in: ordemIds } }] : []),
      ],
    },
    select: {
      id: true,
      data: true,
      rendimentosRegistrados: { select: { qtdeEsperada: true, qtdeReal: true } },
      itens: {
        select: {
          produtoId: true,
          qtdeProduzida: true,
          consumoUnitario: true,
          produto: {
            select: {
              nome: true,
              precoVendaCentavos: true,
              custoTotalCentavos: true,
              custoMaoDeObraCentavos: true,
              custoIndiretoCentavos: true,
            },
          },
        },
      },
    },
  })

  const ordens: OrdemParaCusto[] = ordensDb.map((ordem) => ({
    id: ordem.id,
    data: daDataDoBanco(ordem.data),
    rendimentos: ordem.rendimentosRegistrados,
    itens: ordem.itens.filter((item) => item.qtdeProduzida > 0).map((item) => {
      const consumo = esquemaConsumo.safeParse(item.consumoUnitario)
      return {
        produtoId: item.produtoId,
        nome: item.produto.nome,
        qtdeProduzida: item.qtdeProduzida,
        precoVendaCentavos: item.produto.precoVendaCentavos,
        custoPlanejadoUnitarioCentavos: Math.round(n(item.produto.custoTotalCentavos)),
        custoMaoDeObraCentavos: Math.round(n(item.produto.custoMaoDeObraCentavos)),
        custoIndiretoCentavos: Math.round(n(item.produto.custoIndiretoCentavos)),
        consumoUnitario: consumo.success ? consumo.data : [],
      }
    }),
  }))

  const resultado = calcularCustosRealizados({
    linhas,
    ordens,
    taxaPercent: taxa,
    impostoPercent: config.impostoPercent,
  })

  return {
    ...resultado,
    fechaComCmvReal: fechaComTotal(
      resultado.somaOrdensCentavos,
      resultado.naoAtribuidoCentavos,
      resultado.totalRealizadoCentavos,
    ),
    periodoListaProdutos: periodo,
  }
}

export async function margensRealizadasDosProdutos(
  tenantId: string,
  produtoIds: readonly string[],
): Promise<Map<string, ResultadoCustoRealizado["produtos"][number]>> {
  if (produtoIds.length === 0) return new Map()
  const db = prismaDoTenant(tenantId)
  const tenant = await db.tenant.findUniqueOrThrow({
    where: { id: tenantId },
    select: {
      timezone: true,
      modulos: { where: { modulo: "ESTOQUE", ativo: true }, select: { id: true } },
    },
  })
  if (tenant.modulos.length === 0) return new Map()
  const timezone = tenant.timezone || "America/Sao_Paulo"
  const hoje = hojeNoFuso(timezone)
  const de = `${hoje.slice(0, 7)}-01` as ISODateString
  const realizado = await calcularCustoRealizadoDoPeriodo(tenantId, { de, ate: hoje }, timezone)
  const ids = new Set(produtoIds)
  return new Map(realizado.produtos.filter((p) => ids.has(p.produtoId)).map((p) => [p.produtoId, p]))
}
