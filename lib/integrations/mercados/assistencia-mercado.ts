import { normalizarOfertaDeMercado } from "@/lib/domain/preco-mercado"
import type { OfertaColetada } from "@/lib/integrations/mercados/tipos"

import { extrairMarkdownPublicoComCrawl4Ai } from "./crawl4ai-publico"
import { interpretarPaginaMercadoComOpenRouterFree } from "./openrouter-free"

export type OfertaAssistidaMercado = {
  nome: string
  precoCentavos: number
  tamanhoTexto: string | null
  quantidadeBase: number | null
  unidadeBase: "G" | "ML" | "UN" | null
  modelo: string
  custoCentavos: number
  latenciaMs: number
}

export type DependenciasAssistenciaMercado = {
  crawl4ai?: (url: string) => Promise<string>
  openrouter?: typeof interpretarPaginaMercadoComOpenRouterFree
}

/**
 * Leitura assistida opt-in: Crawl4AI (robots.txt) + LLM gratuita do OpenRouter.
 * Só extrai dados da página pública; nunca grava vínculo nem altera custo do insumo.
 */
export async function extrairOfertaAssistidaMercado(
  url: string,
  deps: DependenciasAssistenciaMercado = {},
): Promise<OfertaAssistidaMercado> {
  const crawl4ai = deps.crawl4ai ?? extrairMarkdownPublicoComCrawl4Ai
  const openrouter = deps.openrouter ?? interpretarPaginaMercadoComOpenRouterFree
  const markdown = await crawl4ai(url)
  const interpretada = await openrouter({ url, markdown })

  if (!interpretada.nome || interpretada.precoCentavos === null) {
    throw new Error(
      `A leitura assistida não encontrou nome ou preço público reconhecível na página: ${url}`,
    )
  }

  const normalizada = normalizarOfertaDeMercado(interpretada.precoCentavos, interpretada.nome, undefined, {
    tamanhoPagina: interpretada.tamanhoTexto,
  })

  return {
    nome: interpretada.nome,
    precoCentavos: interpretada.precoCentavos,
    tamanhoTexto: normalizada.tamanhoTexto ?? interpretada.tamanhoTexto,
    quantidadeBase: normalizada.quantidadeBase,
    unidadeBase: normalizada.unidadeBase,
    modelo: interpretada.modelo,
    custoCentavos: interpretada.custoCentavos,
    latenciaMs: interpretada.latenciaMs,
  }
}

/** Converte a leitura assistida para a oferta gravável no catálogo global, mantendo a URL como código estável. */
export function ofertaColetadaAssistida(url: string, oferta: OfertaAssistidaMercado): OfertaColetada {
  return {
    codigoExterno: url,
    nome: oferta.nome,
    url,
    precoCentavos: oferta.precoCentavos,
    ...(oferta.tamanhoTexto ? { tamanhoPagina: oferta.tamanhoTexto } : {}),
  }
}

/** Tenta o fallback assistido sem derrubar a coleta; erro vira nulo e o parser segue como falha original. */
export async function tentarExtrairOfertaColetadaAssistida(
  url: string,
  deps: DependenciasAssistenciaMercado = {},
): Promise<OfertaColetada | null> {
  try {
    return ofertaColetadaAssistida(url, await extrairOfertaAssistidaMercado(url, deps))
  } catch (erro) {
    console.warn(
      `Leitura assistida não concluiu ${url}: ${erro instanceof Error ? erro.message : "erro desconhecido"}`,
    )
    return null
  }
}
