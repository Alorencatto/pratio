import { fatorParaBase, unidadeBaseDe, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { arredondar, paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"
import type {
  CatalogoDeProducao,
  ProducaoDeProduto,
  ReceitaParaExplosao,
} from "@/lib/domain/explosao-insumos"

/**
 * Consolida necessidade por receita/sub-receita para o plano do período (#198).
 * O fator é o mesmo da explosão (quantidade ÷ rendimento útil); fornadas = teto do fator.
 */

export type PreparoConsolidado = {
  receitaId: string
  nome: string
  modoPreparo: string | null
  tempoPreparoMin: number | null
  /** Frações de rendimento útil necessárias (pode ser decimal). */
  fator: number
  /** Teto do fator (fornadas a preparar). */
  fornadas: number
  /** Sobras em fração de rendimento (fornadas − fator). */
  sobraFator: number
  /** Rendimento da ficha (bruto), para comparar rendimento real (#204/#205). */
  rendimentoFicha: number
  /** Rendimento útil = ficha × (1 − perda%). */
  rendimentoUtil: number
  rendimentoUnidade: string
}

const CEM = paraDecimal(100, "Cem")
const PROFUNDIDADE_MAXIMA_DE_SUB_RECEITA = 1

function rotulo(nome: string | undefined, id: string): string {
  return nome ? `"${nome}"` : id
}

function obter<T>(mapa: ReadonlyMap<string, T>, id: string, descricao: string): T {
  const encontrado = mapa.get(id)
  if (!encontrado) throw new Error(`${descricao} (${id}) não foi encontrado para calcular o preparo.`)
  return encontrado
}

function quantidadeEmBase(quantidade: EntradaDecimal, unidade: UnidadeDeEntrada, nome: string): Decimal {
  const valor = paraDecimal(quantidade, nome)
  if (valor.lte(0)) throw new Error(`${nome} precisa ser maior que zero.`)
  return valor.mul(fatorParaBase(unidade))
}

function rendimentoUtilEmBase(receita: ReceitaParaExplosao): Decimal {
  const nome = rotulo(receita.nome, receita.id)
  const rendimento = quantidadeEmBase(receita.rendimentoQtde, receita.rendimentoUnidade, `O rendimento da receita ${nome}`)
  const perda = paraDecimal(receita.perdaPercent, `A perda da receita ${nome}`)
  if (perda.lt(0) || perda.gte(100)) throw new Error(`A perda da receita ${nome} precisa ser menor que 100%.`)
  return rendimento.mul(CEM.minus(perda).div(CEM))
}

function fatorDaReceita(quantidade: EntradaDecimal, unidade: UnidadeDeEntrada, receita: ReceitaParaExplosao): Decimal {
  const nome = rotulo(receita.nome, receita.id)
  if (unidadeBaseDe(unidade) !== unidadeBaseDe(receita.rendimentoUnidade)) {
    throw new Error(`A unidade do item precisa corresponder ao rendimento da receita ${nome}.`)
  }
  return quantidadeEmBase(quantidade, unidade, `A quantidade da receita ${nome}`).div(rendimentoUtilEmBase(receita))
}

function acumularReceita(
  acumulado: Map<string, Decimal>,
  catalogo: CatalogoDeProducao,
  receita: ReceitaParaExplosao,
  fator: Decimal,
  nivel: number,
): void {
  acumulado.set(receita.id, (acumulado.get(receita.id) ?? zero()).plus(fator))
  for (const item of receita.itens) {
    if (!item.subReceitaId) continue
    if (nivel >= PROFUNDIDADE_MAXIMA_DE_SUB_RECEITA) {
      throw new Error(`Sub-receitas de sub-receitas não são permitidas (receita ${rotulo(receita.nome, receita.id)}).`)
    }
    const sub = obter(catalogo.receitas, item.subReceitaId, "Sub-receita")
    acumularReceita(
      acumulado,
      catalogo,
      sub,
      fator.mul(fatorDaReceita(item.quantidade, item.unidade, sub)),
      nivel + 1,
    )
  }
}

/** Soma fatores por receita/sub-receita a partir do plano (mesma entrada da explosão). */
export function consolidarPreparosPorReceita(
  producao: readonly ProducaoDeProduto[],
  catalogo: CatalogoDeProducao,
): PreparoConsolidado[] {
  const acumulado = new Map<string, Decimal>()

  for (const linha of producao) {
    if (!Number.isInteger(linha.quantidade) || linha.quantidade <= 0) {
      throw new Error("A quantidade planejada de cada produto precisa ser um inteiro maior que zero.")
    }
    const produto = obter(catalogo.produtos, linha.produtoId, "Produto")
    const multiplicador = paraDecimal(linha.quantidade, `A quantidade de ${rotulo(produto.nome, produto.id)}`)
    for (const item of produto.itens) {
      if (!item.receitaId) continue
      const receita = obter(catalogo.receitas, item.receitaId, "Receita")
      const fator = fatorDaReceita(item.quantidade, item.unidade, receita).mul(multiplicador)
      acumularReceita(acumulado, catalogo, receita, fator, 0)
    }
  }

  return [...acumulado.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([receitaId, fatorDecimal]) => {
      const receita = obter(catalogo.receitas, receitaId, "Receita")
      const fator = Number(arredondar(fatorDecimal, 3))
      const fornadas = Math.ceil(fator - 1e-9)
      const sobraFator = Number(arredondar(paraDecimal(fornadas, "Fornadas").minus(fatorDecimal), 3))
      const rendimentoUtil = Number(arredondar(rendimentoUtilEmBase(receita), 3))
      const rendimentoFicha = Number(
        arredondar(
          quantidadeEmBase(receita.rendimentoQtde, receita.rendimentoUnidade, `Rendimento ficha ${receita.id}`),
          3,
        ),
      )
      return {
        receitaId,
        nome: receita.nome ?? "Receita",
        modoPreparo: receita.modoPreparo?.trim() || null,
        tempoPreparoMin: receita.tempoPreparoMin ?? null,
        fator,
        fornadas,
        sobraFator,
        rendimentoFicha,
        rendimentoUtil,
        rendimentoUnidade: receita.rendimentoUnidade,
      }
    })
}
