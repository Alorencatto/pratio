import { fatorParaBase, unidadeBaseDe, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { arredondar, paraDecimal, zero, type Decimal, type EntradaDecimal } from "@/lib/domain/decimal"

/**
 * Explosão de insumos (RF-503, seções 10.3, 10.4 e 10.11, ADR 0014).
 *
 * Tudo em quantidade BRUTA, na unidade base do insumo (g, ml ou un):
 * - `ProdutoItem` de insumo já é bruto (D30/D48): o fator de correção NÃO é reaplicado.
 * - `ReceitaItem` (insumo) aplica o FC uma única vez, e só quando `quantidadeEhBruta = false`.
 * - Receita e sub-receita entram pela fração `quantidade ÷ rendimentoÚtil` (seção 10.4).
 * - Profundidade máxima de uma sub-receita (MVP).
 */

export interface InsumoParaExplosao {
  id: string
  nome?: string
  unidadeBase: UnidadeBase
  fatorCorrecao: EntradaDecimal
}

export interface ItemDeReceitaParaExplosao {
  insumoId?: string | null
  subReceitaId?: string | null
  quantidade: EntradaDecimal
  unidade: UnidadeDeEntrada
  quantidadeEhBruta: boolean
}

export interface ReceitaParaExplosao {
  id: string
  nome?: string
  rendimentoQtde: EntradaDecimal
  rendimentoUnidade: UnidadeDeEntrada
  perdaPercent: EntradaDecimal
  /** Texto de preparo (só leitura na bancada; a explosão ignora). */
  modoPreparo?: string | null
  /** Tempo em minutos (só leitura na bancada; a explosão ignora). */
  tempoPreparoMin?: number | null
  itens: readonly ItemDeReceitaParaExplosao[]
}

export interface ItemDeProdutoParaExplosao {
  insumoId?: string | null
  receitaId?: string | null
  quantidade: EntradaDecimal
  unidade: UnidadeDeEntrada
}

export interface ProdutoParaExplosao {
  id: string
  nome?: string
  itens: readonly ItemDeProdutoParaExplosao[]
}

export interface CatalogoDeProducao {
  produtos: ReadonlyMap<string, ProdutoParaExplosao>
  receitas: ReadonlyMap<string, ReceitaParaExplosao>
  insumos: ReadonlyMap<string, InsumoParaExplosao>
}

export interface ProducaoDeProduto {
  produtoId: string
  quantidade: number
}

export interface NecessidadeDeInsumo {
  insumoId: string
  unidadeBase: UnidadeBase
  /** Quantidade bruta necessária na unidade base, com 3 casas (como `Decimal(12,3)`). */
  quantidade: Decimal
}

/** Casas decimais da necessidade, iguais às das quantidades no banco. */
export const CASAS_DA_NECESSIDADE = 3

const PROFUNDIDADE_MAXIMA_DE_SUB_RECEITA = 1
const CEM = paraDecimal(100, "Cem")

function rotulo(nome: string | undefined, id: string): string {
  return nome ? `"${nome}"` : id
}

function obter<T>(mapa: ReadonlyMap<string, T>, id: string, descricao: string): T {
  const encontrado = mapa.get(id)
  if (!encontrado) throw new Error(`${descricao} (${id}) não foi encontrado para calcular a necessidade.`)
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

interface Contexto {
  catalogo: CatalogoDeProducao
  acumulado: Map<string, Decimal>
}

function acumular(contexto: Contexto, insumoId: string, quantidade: Decimal): void {
  contexto.acumulado.set(insumoId, (contexto.acumulado.get(insumoId) ?? zero()).plus(quantidade))
}

function insumoCompativel(contexto: Contexto, insumoId: string, unidade: UnidadeDeEntrada): InsumoParaExplosao {
  const insumo = obter(contexto.catalogo.insumos, insumoId, "Insumo")
  if (unidadeBaseDe(unidade) !== insumo.unidadeBase) {
    throw new Error(`A unidade do item é incompatível com a unidade base do insumo ${rotulo(insumo.nome, insumo.id)}.`)
  }
  return insumo
}

function explodirReceita(contexto: Contexto, receita: ReceitaParaExplosao, fator: Decimal, nivel: number): void {
  const nome = rotulo(receita.nome, receita.id)
  for (const item of receita.itens) {
    const temInsumo = Boolean(item.insumoId)
    const temSubReceita = Boolean(item.subReceitaId)
    if (temInsumo === temSubReceita) {
      throw new Error(`Cada item da receita ${nome} precisa referenciar exatamente um insumo ou uma sub-receita.`)
    }
    if (item.insumoId) {
      const insumo = insumoCompativel(contexto, item.insumoId, item.unidade)
      const base = quantidadeEmBase(item.quantidade, item.unidade, `A quantidade do item da receita ${nome}`)
      const fc = paraDecimal(insumo.fatorCorrecao, `O fator de correção do insumo ${rotulo(insumo.nome, insumo.id)}`)
      if (fc.lt(1)) throw new Error("O fator de correção precisa ser maior ou igual a 1.")
      const bruta = item.quantidadeEhBruta ? base : base.mul(fc)
      acumular(contexto, insumo.id, bruta.mul(fator))
      continue
    }
    if (nivel >= PROFUNDIDADE_MAXIMA_DE_SUB_RECEITA) {
      throw new Error(`Sub-receitas de sub-receitas não são permitidas (receita ${nome}).`)
    }
    const sub = obter(contexto.catalogo.receitas, item.subReceitaId as string, "Sub-receita")
    explodirReceita(contexto, sub, fator.mul(fatorDaReceita(item.quantidade, item.unidade, sub)), nivel + 1)
  }
}

function explodirProduto(contexto: Contexto, produto: ProdutoParaExplosao, quantidadeProduzida: number): void {
  const nome = rotulo(produto.nome, produto.id)
  const multiplicador = paraDecimal(quantidadeProduzida, `A quantidade de ${nome}`)
  for (const item of produto.itens) {
    const temInsumo = Boolean(item.insumoId)
    const temReceita = Boolean(item.receitaId)
    if (temInsumo === temReceita) {
      throw new Error(`Cada item do produto ${nome} precisa referenciar exatamente um insumo ou uma receita.`)
    }
    if (item.insumoId) {
      const insumo = insumoCompativel(contexto, item.insumoId, item.unidade)
      const base = quantidadeEmBase(item.quantidade, item.unidade, `A quantidade do item do produto ${nome}`)
      acumular(contexto, insumo.id, base.mul(multiplicador))
      continue
    }
    const receita = obter(contexto.catalogo.receitas, item.receitaId as string, "Receita")
    explodirReceita(contexto, receita, fatorDaReceita(item.quantidade, item.unidade, receita).mul(multiplicador), 0)
  }
}

/**
 * Soma a necessidade bruta de cada insumo para as quantidades planejadas de cada produto.
 * Insumos iguais em caminhos e produtos diferentes são somados; o resultado é ordenado por `insumoId`.
 */
export function explodirInsumos(producao: readonly ProducaoDeProduto[], catalogo: CatalogoDeProducao, arredondarResultado = true): NecessidadeDeInsumo[] {
  const contexto: Contexto = { catalogo, acumulado: new Map() }
  for (const linha of producao) {
    if (!Number.isInteger(linha.quantidade) || linha.quantidade <= 0) {
      throw new Error("A quantidade planejada de cada produto precisa ser um inteiro maior que zero.")
    }
    explodirProduto(contexto, obter(catalogo.produtos, linha.produtoId, "Produto"), linha.quantidade)
  }
  return [...contexto.acumulado.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([insumoId, quantidade]) => ({
      insumoId,
      unidadeBase: obter(catalogo.insumos, insumoId, "Insumo").unidadeBase,
      quantidade: arredondarResultado ? arredondar(quantidade, CASAS_DA_NECESSIDADE) : quantidade,
    }))
}
