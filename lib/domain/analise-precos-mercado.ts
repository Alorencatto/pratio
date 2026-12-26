import { textoCorrespondeAosAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import { normalizarOfertaDeMercado } from "@/lib/domain/preco-mercado"
import { classificarTipoProdutoMercado } from "@/lib/domain/tipo-produto-mercado"

export type OfertaParaAnalise = {
  id: string
  nome: string
  mercado: string
  url: string
  precoCentavos: number
  tamanhoTexto: string | null
  coletadoEm: Date
}

/** Agrupa por tipo e unidade para não comparar produtos ou medidas diferentes. */
export function analisarPrecosMercado(termo: string, ofertas: readonly OfertaParaAnalise[]) {
  const grupos = new Map<string, { tipo: string; unidade: string; ofertas: (OfertaParaAnalise & { precoBase: number })[] }>()
  const naoComparaveis: OfertaParaAnalise[] = []
  for (const oferta of ofertas) {
    if (!textoCorrespondeAosAlimentos(oferta.nome, [termo])) continue
    const normalizada = normalizarOfertaDeMercado(oferta.precoCentavos, oferta.nome, undefined, { tamanhoPagina: oferta.tamanhoTexto })
    if (!normalizada.comparavel || normalizada.precoPorUnidadeBaseCentavos === null || !normalizada.unidadeBase) {
      naoComparaveis.push(oferta)
      continue
    }
    const tipo = classificarTipoProdutoMercado(oferta.nome) ?? "TIPO NÃO IDENTIFICADO"
    const chave = `${tipo}:${normalizada.unidadeBase}`
    const grupo = grupos.get(chave) ?? { tipo, unidade: normalizada.unidadeBase, ofertas: [] }
    grupo.ofertas.push({ ...oferta, precoBase: normalizada.precoPorUnidadeBaseCentavos })
    grupos.set(chave, grupo)
  }
  for (const grupo of grupos.values()) grupo.ofertas.sort((a, b) => a.precoBase - b.precoBase || a.nome.localeCompare(b.nome, "pt-BR"))
  return { grupos: [...grupos.values()], naoComparaveis }
}
