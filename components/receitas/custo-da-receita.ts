import { paraUnidadeBase, unidadeBaseDe, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { custoDaReceita, custoDoItemDeInsumo, custoDoItemDeSubReceita } from "@/lib/domain/receita"

export interface ItemDaReceita {
  insumoId: string | null
  subReceitaId: string | null
  quantidade: number
  unidade: UnidadeDeEntrada
  quantidadeEhBruta: boolean
  ordem: number
}

export interface InsumoComCusto {
  id: string
  nome?: string
  unidadeBase: UnidadeBase
  custoPorUnidadeBaseCentavos?: number | null
  fatorCorrecao?: number
  fatorCoccao?: number
}

export interface SubReceitaComCusto {
  id: string
  nome?: string
  rendimentoUnidade: UnidadeDeEntrada
  custoPorRendimentoCentavos?: number | null
}

export interface CustoDoItemEstimado {
  chave: string
  nome: string
  custoCentavos: number
}

export interface EstimativaDeCusto {
  custoTotalCentavos: number
  /** Rendimento útil (descontada a perda) na unidade base: g, ml ou un. */
  rendimentoUtilBase: number
  custoPorRendimentoCentavos: number
  unidadeBase: UnidadeBase
  itens: CustoDoItemEstimado[]
}

export interface RendimentoSugerido {
  rendimentoQtde: number
  rendimentoUnidade: UnidadeBase
}

/**
 * Contribuição do item ao rendimento pronto (§10.3):
 * - quantidade bruta: limpa com FC e aplica FCoc (cru → cozido)
 * - quantidade líquida: já limpa; aplica só FCoc
 * Sub-receita: usa a quantidade informada (já é rendimento da sub).
 */
function quantidadeProntaDoItem(
  item: ItemDaReceita,
  insumos: InsumoComCusto[],
  subReceitas: SubReceitaComCusto[],
): { quantidade: number; unidade: UnidadeBase } | null {
  if (item.insumoId) {
    const insumo = insumos.find((i) => i.id === item.insumoId)
    if (!insumo) return null
    if (unidadeBaseDe(item.unidade) !== insumo.unidadeBase) return null
    const fatorCoccao = insumo.fatorCoccao ?? 1
    if (!(fatorCoccao > 0)) return null
    const detalhe = custoDoItemDeInsumo(
      { quantidade: paraUnidadeBase(item.quantidade, item.unidade), unidade: insumo.unidadeBase, quantidadeEhBruta: item.quantidadeEhBruta },
      { custoPorUnidadeBaseCentavos: 0, fatorCorrecao: insumo.fatorCorrecao ?? 1, unidadeBase: insumo.unidadeBase },
    )
    return { quantidade: detalhe.qtdeLiquidaBase * fatorCoccao, unidade: insumo.unidadeBase }
  }
  const sub = subReceitas.find((r) => r.id === item.subReceitaId)
  if (!sub) return null
  const base = unidadeBaseDe(item.unidade)
  if (unidadeBaseDe(sub.rendimentoUnidade) !== base) return null
  return { quantidade: paraUnidadeBase(item.quantidade, item.unidade), unidade: base }
}

/** Converte g↔ml com densidade 1 para sugerir rendimento; UN não mistura. */
function converterParaBase(quantidade: number, de: UnidadeBase, para: UnidadeBase): number | null {
  if (de === para) return quantidade
  if ((de === "G" && para === "ML") || (de === "ML" && para === "G")) return quantidade
  return null
}

function basePreferida(bases: UnidadeBase[], preferida?: UnidadeBase): UnidadeBase | null {
  if (preferida && preferida !== "UN" && bases.includes(preferida)) return preferida
  if (bases.includes("G")) return "G"
  if (bases.includes("ML")) return "ML"
  if (bases.includes("UN") && bases.length === 1) return "UN"
  return null
}

/**
 * Soma o peso/volume pronto dos itens (após FC e FCoc) para sugerir o rendimento.
 * Mistura g/ml: converte com densidade 1 para a base preferida.
 */
export function estimarRendimentoDosItens(
  itens: ItemDaReceita[],
  insumos: InsumoComCusto[],
  subReceitas: SubReceitaComCusto[],
  unidadePreferida?: UnidadeBase,
): RendimentoSugerido | null {
  if (!itens.length) return null
  try {
    const partes: Array<{ quantidade: number; unidade: UnidadeBase }> = []
    for (const item of itens) {
      const parte = quantidadeProntaDoItem(item, insumos, subReceitas)
      if (!parte) return null
      partes.push(parte)
    }
    const bases = [...new Set(partes.map((parte) => parte.unidade))]
    const alvo = bases.length === 1 ? bases[0]! : basePreferida(bases, unidadePreferida)
    if (!alvo) return null
    let total = 0
    for (const parte of partes) {
      const convertida = converterParaBase(parte.quantidade, parte.unidade, alvo)
      if (convertida === null) return null
      total += convertida
    }
    if (!(total > 0)) return null
    return { rendimentoQtde: Math.round(total * 1000) / 1000, rendimentoUnidade: alvo }
  } catch {
    return null
  }
}

/**
 * Estimativa ao vivo do custo da receita, com as mesmas funções puras de `lib/domain/receita.ts`
 * que o servidor usa ao salvar (ADR 0038). Devolve null quando o papel não vê custo, falta dado
 * ou algum item ainda está incompleto; o valor gravado continua sendo o do servidor.
 */
export function estimarCustoDaReceita(
  dados: { rendimentoQtde: number; rendimentoUnidade: UnidadeDeEntrada; perdaPercent: number; itens: ItemDaReceita[] },
  insumos: InsumoComCusto[],
  subReceitas: SubReceitaComCusto[],
): EstimativaDeCusto | null {
  try {
    const itens: CustoDoItemEstimado[] = dados.itens.map((item) => {
      if (item.insumoId) {
        const insumo = insumos.find((i) => i.id === item.insumoId)
        if (!insumo || typeof insumo.custoPorUnidadeBaseCentavos !== "number") throw new Error("sem custo")
        if (unidadeBaseDe(item.unidade) !== insumo.unidadeBase) throw new Error("unidade")
        const quantidade = paraUnidadeBase(item.quantidade, item.unidade)
        const custoCentavos = custoDoItemDeInsumo(
          { quantidade, unidade: insumo.unidadeBase, quantidadeEhBruta: item.quantidadeEhBruta },
          { custoPorUnidadeBaseCentavos: insumo.custoPorUnidadeBaseCentavos, fatorCorrecao: insumo.fatorCorrecao ?? 1, unidadeBase: insumo.unidadeBase },
        ).custoCentavos
        return { chave: item.insumoId, nome: insumo.nome ?? "Insumo", custoCentavos }
      }
      const sub = subReceitas.find((r) => r.id === item.subReceitaId)
      if (!sub || typeof sub.custoPorRendimentoCentavos !== "number") throw new Error("sem custo")
      if (unidadeBaseDe(sub.rendimentoUnidade) !== unidadeBaseDe(item.unidade)) throw new Error("unidade")
      return {
        chave: item.subReceitaId as string,
        nome: sub.nome ?? "Sub-receita",
        custoCentavos: custoDoItemDeSubReceita(paraUnidadeBase(item.quantidade, item.unidade), sub.custoPorRendimentoCentavos),
      }
    })
    const rendimentoBase = paraUnidadeBase(dados.rendimentoQtde, dados.rendimentoUnidade)
    const r = custoDaReceita(itens.map((linha) => linha.custoCentavos), rendimentoBase, dados.perdaPercent)
    return {
      custoTotalCentavos: r.custoTotalCentavos,
      rendimentoUtilBase: r.rendimentoUtil,
      custoPorRendimentoCentavos: r.custoPorRendimentoCentavos,
      unidadeBase: unidadeBaseDe(dados.rendimentoUnidade),
      itens,
    }
  } catch {
    return null
  }
}

/** Custo por kg, por litro ou por unidade, que é como o produtor pensa o preço. */
export function custoPorUnidadeDeVenda(e: EstimativaDeCusto): { rotulo: string; centavos: number } {
  if (e.unidadeBase === "G") return { rotulo: "Custo por kg", centavos: e.custoPorRendimentoCentavos * 1000 }
  if (e.unidadeBase === "ML") return { rotulo: "Custo por litro", centavos: e.custoPorRendimentoCentavos * 1000 }
  return { rotulo: "Custo por unidade", centavos: e.custoPorRendimentoCentavos }
}

/** Rendimento útil legível: 1,14 kg, 950 ml, 24 un. */
export function rendimentoLegivel(e: EstimativaDeCusto): string {
  const fmt = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })
  if (e.unidadeBase === "G") return e.rendimentoUtilBase >= 1000 ? `${fmt(e.rendimentoUtilBase / 1000)} kg` : `${fmt(e.rendimentoUtilBase)} g`
  if (e.unidadeBase === "ML") return e.rendimentoUtilBase >= 1000 ? `${fmt(e.rendimentoUtilBase / 1000)} L` : `${fmt(e.rendimentoUtilBase)} ml`
  return `${fmt(e.rendimentoUtilBase)} un`
}
