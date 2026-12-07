import type { DadosDoLote } from "./campos-do-lote"
import type { UnidadeBase, UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import {
  quantidadeNaBaseDaNota,
  sugerirInsumoDaNota,
} from "@/lib/domain/nota-de-compra"
import type { ItemRascunhoCompra } from "@/lib/domain/rascunho-compra"
import type { RespostaNotaIA } from "@/lib/integrations/ia/contratos"

export type InsumoDaRevisao = {
  id: string
  nome: string
  unidadeBase: string
}

export type LinhaRevisao = DadosDoLote & {
  chave: string
  descricao: string
  modo: "existente" | "novo"
  insumoId: string
  nomeNovo: string
  unidadeEntrada: UnidadeDeEntrada
  embalagemQuantidade: string
  embalagemPreco: string
  quantidade: string
  valor: string
  atualizaCusto: boolean
  confianca?: "ALTA" | "MEDIA" | "BAIXA" | null
}

export const UNIDADES_DA_NOTA: { value: UnidadeDeEntrada; label: string }[] = [
  { value: "G", label: "g" },
  { value: "KG", label: "kg" },
  { value: "ML", label: "ml" },
  { value: "L", label: "l" },
  { value: "UN", label: "un" },
]

export function centavosDaNota(valor: string) {
  const entrada = valor.trim().replace(",", ".")
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(entrada)) return null
  const [inteiro, decimal = ""] = entrada.split(".")
  const total = Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"))
  return total > 0 ? total : null
}

export function reaisDeCentavosDaNota(centavosValor: number | null) {
  if (centavosValor === null) return ""
  return new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }).format(centavosValor / 100)
}

export function montarLinhasDaNota(
  proposta: RespostaNotaIA,
  insumos: InsumoDaRevisao[],
): LinhaRevisao[] {
  return proposta.itens.map((item, indice) => {
    const sugestao = sugerirInsumoDaNota(item.descricao, insumos)
    const vinculado = sugestao ? insumos.find((i) => i.id === sugestao.id) : null
    const unidadeNota = item.unidade
    const baseVinculada = vinculado ? (vinculado.unidadeBase as UnidadeBase) : null
    let quantidade = ""
    if (vinculado && baseVinculada && item.quantidade !== null && unidadeNota) {
      quantidade = quantidadeNaBaseDaNota(item.quantidade, unidadeNota, baseVinculada) ?? ""
    } else if (!vinculado && item.quantidade !== null && unidadeNota) {
      const baseNota: UnidadeBase = unidadeNota === "KG" || unidadeNota === "G"
        ? "G"
        : unidadeNota === "L" || unidadeNota === "ML"
          ? "ML"
          : "UN"
      quantidade = quantidadeNaBaseDaNota(item.quantidade, unidadeNota, baseNota) ?? ""
    }

    const unidadeEntrada: UnidadeDeEntrada = item.embalagemUnidade
      ?? item.unidade
      ?? (baseVinculada === "G" ? "G" : baseVinculada === "ML" ? "ML" : "UN")

    const embalagemQtde = item.embalagemQuantidade !== null
      ? String(item.embalagemQuantidade)
      : "1"

    return {
      chave: `linha-${indice}`,
      descricao: item.descricao,
      modo: vinculado ? "existente" as const : "novo" as const,
      insumoId: vinculado?.id ?? "",
      nomeNovo: item.descricao.slice(0, 80),
      unidadeEntrada,
      embalagemQuantidade: embalagemQtde,
      embalagemPreco: reaisDeCentavosDaNota(item.precoTotalCentavos),
      quantidade,
      valor: reaisDeCentavosDaNota(item.precoTotalCentavos),
      atualizaCusto: !vinculado,
      confianca: null,
    }
  })
}

/** Monta linhas a partir de um rascunho do servidor (confiança e sugestões já calculadas). */
export function montarLinhasDoRascunho(
  itens: readonly ItemRascunhoCompra[],
  insumos: InsumoDaRevisao[],
): LinhaRevisao[] {
  return itens
    .filter((item) => item.status === "PENDENTE")
    .map((item) => {
      const vinculado = item.sugestao
        ? insumos.find((insumo) => insumo.id === item.sugestao!.insumoId)
        : null
      const unidadeNota = item.unidade
      const baseVinculada = vinculado ? (vinculado.unidadeBase as UnidadeBase) : null
      let quantidade = ""
      if (vinculado && baseVinculada && item.quantidade !== null && unidadeNota) {
        quantidade = quantidadeNaBaseDaNota(item.quantidade, unidadeNota, baseVinculada) ?? ""
      } else if (!vinculado && item.quantidade !== null && unidadeNota) {
        const baseNota: UnidadeBase = unidadeNota === "KG" || unidadeNota === "G"
          ? "G"
          : unidadeNota === "L" || unidadeNota === "ML"
            ? "ML"
            : "UN"
        quantidade = quantidadeNaBaseDaNota(item.quantidade, unidadeNota, baseNota) ?? ""
      }
      const unidadeEntrada: UnidadeDeEntrada = item.embalagemUnidade
        ?? item.unidade
        ?? (baseVinculada === "G" ? "G" : baseVinculada === "ML" ? "ML" : "UN")
      return {
        chave: item.chave,
        descricao: item.descricao,
        modo: vinculado ? "existente" as const : "novo" as const,
        insumoId: vinculado?.id ?? "",
        nomeNovo: item.descricao.slice(0, 80),
        unidadeEntrada,
        embalagemQuantidade: item.embalagemQuantidade !== null ? String(item.embalagemQuantidade) : "1",
        embalagemPreco: reaisDeCentavosDaNota(item.precoTotalCentavos),
        quantidade,
        valor: reaisDeCentavosDaNota(item.precoTotalCentavos),
        atualizaCusto: true,
        confianca: item.sugestao?.confianca ?? null,
      }
    })
}
