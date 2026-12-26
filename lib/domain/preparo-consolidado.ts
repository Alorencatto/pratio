/**
 * Preparo consolidado por receita (#198).
 *
 * Para a produção do período, soma a quantidade necessária de cada receita e
 * sub-receita, o rendimento útil (já com a perda), as fornadas e a sobra.
 * Sem banco e sem custo.
 */

import { fatorParaBase, unidadeBaseDe, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { arredondar, paraDecimal, zero, type Decimal } from "@/lib/domain/decimal"
import {
  CASAS_DA_NECESSIDADE,
  type CatalogoDeProducao,
  type ProducaoDeProduto,
  type ReceitaParaExplosao,
} from "@/lib/domain/explosao-insumos"

export type PapelDaReceitaNoPreparo = "RECEITA" | "SUB_RECEITA"

export interface PreparoConsolidado {
  receitaId: string
  nome: string
  unidade: UnidadeDeEntrada
  papel: PapelDaReceitaNoPreparo
  /** Quantidade necessária na unidade de rendimento da receita. */
  quantidadeNecessaria: string
  /** Rendimento útil de uma fornada, já descontada a perda. */
  rendimento: string
  fornadas: number
  sobra: string
}

const CEM = paraDecimal(100, "Cem")
const PROFUNDIDADE_MAXIMA_DE_SUB_RECEITA = 1

function obterReceita(catalogo: CatalogoDeProducao, id: string): ReceitaParaExplosao {
  const receita = catalogo.receitas.get(id)
  if (!receita) throw new Error(`Receita (${id}) não foi encontrada para calcular o preparo.`)
  return receita
}

function quantidadeEmBase(quantidade: Decimal, unidade: UnidadeDeEntrada): Decimal {
  return quantidade.mul(fatorParaBase(unidade))
}

function rendimentoUtilEmBase(receita: ReceitaParaExplosao): Decimal {
  const rendimento = quantidadeEmBase(paraDecimal(receita.rendimentoQtde, "rendimento"), receita.rendimentoUnidade)
  const perda = paraDecimal(receita.perdaPercent, "perda")
  if (perda.lt(0) || perda.gte(100)) {
    throw new Error(`A perda da receita "${receita.nome ?? receita.id}" precisa ser menor que 100%.`)
  }
  if (rendimento.lte(0)) throw new Error(`O rendimento da receita ${receita.id} precisa ser maior que zero.`)
  return rendimento.mul(CEM.minus(perda).div(CEM))
}

function naUnidadeDoRendimento(quantidadeBase: Decimal, receita: ReceitaParaExplosao): Decimal {
  return quantidadeBase.div(fatorParaBase(receita.rendimentoUnidade))
}

function acumular(mapa: Map<string, Decimal>, receitaId: string, quantidadeBase: Decimal) {
  mapa.set(receitaId, (mapa.get(receitaId) ?? zero()).plus(quantidadeBase))
}

function somarReceitaDoProduto(
  catalogo: CatalogoDeProducao,
  receitaId: string,
  quantidade: Decimal,
  unidade: UnidadeDeEntrada,
  quantidadeProduzida: number,
  acumulado: Map<string, Decimal>,
) {
  const receita = obterReceita(catalogo, receitaId)
  if (unidadeBaseDe(unidade) !== unidadeBaseDe(receita.rendimentoUnidade)) {
    throw new Error(`A unidade do item precisa corresponder ao rendimento da receita "${receita.nome ?? receita.id}".`)
  }
  acumular(acumulado, receitaId, quantidadeEmBase(quantidade, unidade).mul(quantidadeProduzida))
}

function somarSubReceitas(
  catalogo: CatalogoDeProducao,
  receitaId: string,
  quantidadeBase: Decimal,
  acumulado: Map<string, Decimal>,
  nivel: number,
) {
  const receita = obterReceita(catalogo, receitaId)
  const fator = quantidadeBase.div(rendimentoUtilEmBase(receita))
  for (const item of receita.itens) {
    if (!item.subReceitaId) continue
    if (nivel >= PROFUNDIDADE_MAXIMA_DE_SUB_RECEITA) {
      throw new Error(`Sub-receitas de sub-receitas não são permitidas (receita ${receita.nome ?? receita.id}).`)
    }
    const sub = obterReceita(catalogo, item.subReceitaId)
    if (unidadeBaseDe(item.unidade) !== unidadeBaseDe(sub.rendimentoUnidade)) {
      throw new Error(`A unidade do item precisa corresponder ao rendimento da receita "${sub.nome ?? sub.id}".`)
    }
    const necessario = quantidadeEmBase(paraDecimal(item.quantidade, "quantidade"), item.unidade).mul(fator)
    acumular(acumulado, sub.id, necessario)
  }
}

function linha(
  receita: ReceitaParaExplosao,
  quantidadeBase: Decimal,
  papel: PapelDaReceitaNoPreparo,
): PreparoConsolidado {
  const rendimentoBase = rendimentoUtilEmBase(receita)
  const fornadas = quantidadeBase.div(rendimentoBase).ceil().toNumber()
  const produzido = rendimentoBase.mul(fornadas)
  return {
    receitaId: receita.id,
    nome: receita.nome ?? receita.id,
    unidade: receita.rendimentoUnidade,
    papel,
    quantidadeNecessaria: arredondar(naUnidadeDoRendimento(quantidadeBase, receita), CASAS_DA_NECESSIDADE).toString(),
    rendimento: arredondar(naUnidadeDoRendimento(rendimentoBase, receita), CASAS_DA_NECESSIDADE).toString(),
    fornadas,
    sobra: arredondar(naUnidadeDoRendimento(produzido.minus(quantidadeBase), receita), CASAS_DA_NECESSIDADE).toString(),
  }
}

/** Consolida receitas e sub-receitas da produção planejada. Receita compartilhada entra uma vez. */
export function consolidarPreparo(
  producao: readonly ProducaoDeProduto[],
  catalogo: CatalogoDeProducao,
): PreparoConsolidado[] {
  const diretas = new Map<string, Decimal>()
  for (const linhaProducao of producao) {
    if (!Number.isInteger(linhaProducao.quantidade) || linhaProducao.quantidade <= 0) {
      throw new Error("A quantidade planejada de cada produto precisa ser um inteiro maior que zero.")
    }
    const produto = catalogo.produtos.get(linhaProducao.produtoId)
    if (!produto) throw new Error(`Produto (${linhaProducao.produtoId}) não foi encontrado para calcular a necessidade.`)
    for (const item of produto.itens) {
      if (!item.receitaId) continue
      somarReceitaDoProduto(
        catalogo,
        item.receitaId,
        paraDecimal(item.quantidade, "quantidade"),
        item.unidade,
        linhaProducao.quantidade,
        diretas,
      )
    }
  }

  const todas = new Map(diretas)
  for (const [receitaId, quantidade] of diretas) {
    somarSubReceitas(catalogo, receitaId, quantidade, todas, 0)
  }

  const usadasComoSub = new Set<string>()
  for (const receitaId of diretas.keys()) {
    for (const item of obterReceita(catalogo, receitaId).itens) {
      if (item.subReceitaId) usadasComoSub.add(item.subReceitaId)
    }
  }

  return [...todas.entries()]
    .map(([receitaId, quantidade]) => {
      const receita = obterReceita(catalogo, receitaId)
      const papel: PapelDaReceitaNoPreparo =
        usadasComoSub.has(receitaId) && !diretas.has(receitaId) ? "SUB_RECEITA" : "RECEITA"
      return linha(receita, quantidade, papel)
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR") || a.receitaId.localeCompare(b.receitaId))
}

/**
 * Insumos das receitas consolidadas, sem os insumos diretos do produto.
 * Cada receita contribui só com os próprios insumos; a sub-receita entra pela linha dela.
 */
export function insumosDasReceitasConsolidadas(
  preparos: readonly PreparoConsolidado[],
  catalogo: CatalogoDeProducao,
): Map<string, string> {
  const acumulado = new Map<string, Decimal>()
  for (const preparo of preparos) {
    const receita = obterReceita(catalogo, preparo.receitaId)
    const quantidadeBase = quantidadeEmBase(paraDecimal(preparo.quantidadeNecessaria, "quantidade"), preparo.unidade)
    const fator = quantidadeBase.div(rendimentoUtilEmBase(receita))
    for (const item of receita.itens) {
      if (!item.insumoId) continue
      const insumo = catalogo.insumos.get(item.insumoId)
      if (!insumo) throw new Error(`Insumo (${item.insumoId}) não foi encontrado para calcular a necessidade.`)
      const base = quantidadeEmBase(paraDecimal(item.quantidade, "quantidade"), item.unidade)
      const fc = paraDecimal(insumo.fatorCorrecao, "fator")
      const bruta = item.quantidadeEhBruta ? base : base.mul(fc)
      acumulado.set(item.insumoId, (acumulado.get(item.insumoId) ?? zero()).plus(bruta.mul(fator)))
    }
  }
  return new Map(
    [...acumulado.entries()].map(([id, quantidade]) => [id, arredondar(quantidade, CASAS_DA_NECESSIDADE).toString()]),
  )
}
