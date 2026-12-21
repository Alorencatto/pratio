import { reaisParaCentavos } from "@/lib/domain/preco-mercado"
import { ROTAS_PROIBIDAS_PAGUE_MENOS } from "@/lib/domain/robots-mercado"

import { buscarTextoPublico, esperar } from "./http-mercado"
import {
  ErroParserMercado,
  PAUSA_ENTRE_REQUISICOES_MS,
  tamanhoDaPaginaSeNecessario,
  type AdaptadorMercado,
  type FetchMercado,
  type OfertaColetada,
} from "./tipos"

const BASE = "https://www.superpaguemenos.com.br"
const CEP_SALTO = "13321384"

export function extrairUrlsDoSitemapProdutos(xml: string): string[] {
  return [...xml.matchAll(/https:\/\/www\.superpaguemenos\.com\.br\/[^<\s"]+\/p/g)].map((m) => m[0]!)
}

export function extrairSitemapsDeProduto(xml: string): string[] {
  return [...xml.matchAll(/https:\/\/www\.superpaguemenos\.com\.br\/sitemap\/product-\d+\.xml/g)].map((m) => m[0]!)
}

export function extrairOfertaPagueMenos(html: string, url: string): OfertaColetada | null {
  const nome =
    html.match(/property="og:title"\s+content="([^"]+)"/i)?.[1]
    ?? html.match(/"name"\s*:\s*"([^"]+)"/)?.[1]
  const precoTexto =
    html.match(/property="product:price:amount"\s+content="([^"]+)"/i)?.[1]
    ?? html.match(/"price"\s*:\s*([0-9]+(?:\.[0-9]+)?)/)?.[1]
  const sku = html.match(/"sku"\s*:\s*"([^"]+)"/)?.[1] ?? url
  if (!nome || !precoTexto) return null
  const preco = Number(precoTexto)
  if (!Number.isFinite(preco) || preco <= 0) return null
  const oferta: OfertaColetada = { codigoExterno: sku, nome, url, precoCentavos: reaisParaCentavos(preco) }
  const tamanhoPagina = tamanhoDaPaginaSeNecessario(nome, html, url)
  return tamanhoPagina ? { ...oferta, tamanhoPagina } : oferta
}

async function tentarCepSalto(fetchFn: FetchMercado): Promise<void> {
  try {
    await fetchFn(`${BASE}/api/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "Pratio/1.0" },
      body: JSON.stringify({ public: { postalCode: { value: CEP_SALTO } } }),
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    // Sem CEP a loja ainda publica preço; a coleta segue com o catálogo público.
  }
}

export const adaptadorPagueMenos: AdaptadorMercado = {
  codigo: "PAGUE_MENOS",
  async listarUrls(fetchFn) {
    await tentarCepSalto(fetchFn)
    const indice = await buscarTextoPublico(fetchFn, `${BASE}/sitemap.xml`, ROTAS_PROIBIDAS_PAGUE_MENOS)
    const sitemaps = extrairSitemapsDeProduto(indice)
    const urls: string[] = []
    for (const sitemap of sitemaps) {
      await esperar(PAUSA_ENTRE_REQUISICOES_MS)
      const xml = await buscarTextoPublico(fetchFn, sitemap, ROTAS_PROIBIDAS_PAGUE_MENOS)
      urls.push(...extrairUrlsDoSitemapProdutos(xml))
    }
    return [...new Set(urls)]
  },
  async lerOfertas(fetchFn, url) {
    const html = await buscarTextoPublico(fetchFn, url, ROTAS_PROIBIDAS_PAGUE_MENOS)
    const oferta = extrairOfertaPagueMenos(html, url)
    if (!oferta) throw new ErroParserMercado(url)
    return [oferta]
  },
}
