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
  unidadeBase: UnidadeBase
  custoPorUnidadeBaseCentavos?: number | null
  fatorCorrecao?: number
}

export interface SubReceitaComCusto {
  id: string
  rendimentoUnidade: UnidadeDeEntrada
  custoPorRendimentoCentavos?: number | null
}

export interface EstimativaDeCusto {
  custoTotalCentavos: number
  /** Rendimento útil (descontada a perda) na unidade base: g, ml ou un. */
  rendimentoUtilBase: number
  custoPorRendimentoCentavos: number
  unidadeBase: UnidadeBase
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
    const custos = dados.itens.map((item) => {
      if (item.insumoId) {
        const insumo = insumos.find((i) => i.id === item.insumoId)
        if (!insumo || typeof insumo.custoPorUnidadeBaseCentavos !== "number") throw new Error("sem custo")
        if (unidadeBaseDe(item.unidade) !== insumo.unidadeBase) throw new Error("unidade")
        const quantidade = paraUnidadeBase(item.quantidade, item.unidade)
        return custoDoItemDeInsumo(
          { quantidade, unidade: insumo.unidadeBase, quantidadeEhBruta: item.quantidadeEhBruta },
          { custoPorUnidadeBaseCentavos: insumo.custoPorUnidadeBaseCentavos, fatorCorrecao: insumo.fatorCorrecao ?? 1, unidadeBase: insumo.unidadeBase },
        ).custoCentavos
      }
      const sub = subReceitas.find((r) => r.id === item.subReceitaId)
      if (!sub || typeof sub.custoPorRendimentoCentavos !== "number") throw new Error("sem custo")
      if (unidadeBaseDe(sub.rendimentoUnidade) !== unidadeBaseDe(item.unidade)) throw new Error("unidade")
      return custoDoItemDeSubReceita(paraUnidadeBase(item.quantidade, item.unidade), sub.custoPorRendimentoCentavos)
    })
    const rendimentoBase = paraUnidadeBase(dados.rendimentoQtde, dados.rendimentoUnidade)
    const r = custoDaReceita(custos, rendimentoBase, dados.perdaPercent)
    return {
      custoTotalCentavos: r.custoTotalCentavos,
      rendimentoUtilBase: r.rendimentoUtil,
      custoPorRendimentoCentavos: r.custoPorRendimentoCentavos,
      unidadeBase: unidadeBaseDe(dados.rendimentoUnidade),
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
