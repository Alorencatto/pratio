import { reaisParaCentavos } from "@/lib/domain/preco-mercado"
import { ROTAS_PROIBIDAS_MAX, garantirUrlPermitida } from "@/lib/domain/robots-mercado"

import { buscarTextoPublico } from "./http-mercado"
import {
  ErroParserMercado,
  tamanhoDaPaginaSeNecessario,
  type AdaptadorMercado,
  type OfertaColetada,
} from "./tipos"

const BASE = "https://www.maxatacadista.com.br"

export const URLS_PUBLICAS_MAX_ATACADISTA = [
  `${BASE}/lojas/encartes-e-videos/`,
  `${BASE}/promocoes`,
  `${BASE}/`,
] as const

type JsonLdProduto = {
  "@type"?: string | string[]
  name?: string
  sku?: string
  url?: string
  offers?: { price?: string | number } | { price?: string | number }[]
  itemListElement?: { item?: JsonLdProduto; name?: string; url?: string }[]
}

function extrairProdutosJsonLd(html: string, urlPagina: string): OfertaColetada[] {
  const ofertas: OfertaColetada[] = []
  const vistos = new Set<string>()

  const adicionar = (item: JsonLdProduto) => {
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
      const parsed = JSON.parse(corpo) as JsonLdProduto | JsonLdProduto[]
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
      // ignora bloco JSON-LD inválido
    }
  }
  return ofertas
}

/**
 * Extrai ofertas públicas do Max Atacadista quando disponíveis em JSON-LD/HTML.
 * O portal web principal é institucional (encartes em imagem/app); sem preço no HTML,
 * sinaliza ErroParserMercado para acionar o crawler Crawl4AI + IA quando habilitado.
 */
export function extrairProdutosMaxAtacadista(html: string, url: string): OfertaColetada[] {
  return extrairProdutosJsonLd(html, url)
}

export const adaptadorMaxAtacadista: AdaptadorMercado = {
  codigo: "MAX_ATACADISTA",
  async listarUrls() {
    return [...URLS_PUBLICAS_MAX_ATACADISTA]
  },
  async lerOfertas(fetchFn, url) {
    garantirUrlPermitida(url, ROTAS_PROIBIDAS_MAX)
    const html = await buscarTextoPublico(fetchFn, url)
    const ofertas = extrairProdutosMaxAtacadista(html, url)
    if (ofertas.length === 0) {
      throw new ErroParserMercado(
        url,
        "site institucional do Max Atacadista sem preços públicos no HTML estático",
      )
    }
    return ofertas
  },
}
