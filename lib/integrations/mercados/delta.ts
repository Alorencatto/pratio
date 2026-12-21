import { reaisParaCentavos } from "@/lib/domain/preco-mercado"
import { ROTAS_PROIBIDAS_DELTA, garantirUrlPermitida } from "@/lib/domain/robots-mercado"

import { buscarTextoPublico } from "./http-mercado"
import {
  ErroParserMercado,
  tamanhoDaPaginaSeNecessario,
  type AdaptadorMercado,
  type OfertaColetada,
} from "./tipos"

const BASE = "https://www.loja.deltasuper.com.br"

export const URLS_PUBLICAS_DELTA = [`${BASE}/`] as const

type JsonLdProdutoDelta = {
  name?: string
  sku?: string
  url?: string
  offers?: { price?: string | number } | { price?: string | number }[]
  itemListElement?: { item?: JsonLdProdutoDelta }[]
}

/**
 * Extrai produtos de JSON-LD ou HTML pré-renderizado da loja Delta Supermercados.
 * Como a loja é uma SPA Angular (VIPCommerce) e o robots.txt proíbe /busca e /filtro,
 * sem produtos no HTML estático o adaptador lança ErroParserMercado para o Crawl4AI renderizar.
 */
export function extrairProdutosDelta(html: string, urlPagina: string): OfertaColetada[] {
  const ofertas: OfertaColetada[] = []
  const vistos = new Set<string>()

  const adicionar = (item: JsonLdProdutoDelta) => {
    const offer = Array.isArray(item.offers) ? item.offers[0] : item.offers
    const preco = offer?.price !== undefined ? Number(String(offer.price).replace(",", ".")) : Number.NaN
    const nome = item.name?.trim()
    if (!nome || !Number.isFinite(preco) || preco <= 0) return
    const url = item.url ? new URL(item.url, BASE).toString() : urlPagina
    const codigoExterno = item.sku?.trim() || `${url}#${nome.toLowerCase()}`
    if (vistos.has(codigoExterno)) return
    vistos.add(codigoExterno)
    const tamanhoPagina = tamanhoDaPaginaSeNecessario(nome, html, url)
    ofertas.push({
      codigoExterno,
      nome,
      url,
      precoCentavos: reaisParaCentavos(preco),
      ...(tamanhoPagina ? { tamanhoPagina } : {}),
    })
  }

  for (const match of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    const corpo = match[1]?.trim()
    if (!corpo) continue
    try {
      const parsed = JSON.parse(corpo) as JsonLdProdutoDelta | JsonLdProdutoDelta[]
      const lista = Array.isArray(parsed) ? parsed : [parsed]
      for (const bloco of lista) {
        if (Array.isArray(bloco.itemListElement)) {
          for (const elem of bloco.itemListElement) {
            if (elem.item) adicionar(elem.item)
          }
        }
        adicionar(bloco)
      }
    } catch {
      // ignora JSON-LD malformado
    }
  }
  return ofertas
}

export const adaptadorDelta: AdaptadorMercado = {
  codigo: "DELTA",
  async listarUrls() {
    return [...URLS_PUBLICAS_DELTA]
  },
  async lerOfertas(fetchFn, url) {
    garantirUrlPermitida(url, ROTAS_PROIBIDAS_DELTA)
    const html = await buscarTextoPublico(fetchFn, url)
    const ofertas = extrairProdutosDelta(html, url)
    if (ofertas.length === 0) {
      throw new ErroParserMercado(
        url,
        "vitrine SPA do Delta Supermercados sem produtos no HTML estático; requer crawler",
      )
    }
    return ofertas
  },
}
