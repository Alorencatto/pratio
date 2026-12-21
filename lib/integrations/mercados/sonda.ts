import { reaisParaCentavos } from "@/lib/domain/preco-mercado"
import { ROTAS_PROIBIDAS_SONDA, garantirUrlPermitida } from "@/lib/domain/robots-mercado"

import { buscarTextoPublico } from "./http-mercado"
import {
  ErroParserMercado,
  type AdaptadorMercado,
  type OfertaColetada,
} from "./tipos"

const BASE = "https://www.sondadelivery.com.br"

export const CATEGORIAS_PADRAO_SONDA = [
  "/delivery/categoria/Mercearia-l",
  "/delivery/categoria/Basica",
  "/delivery/categoria/Bebidas2",
  "/delivery/categoria/Limpeza",
] as const

export function urlPesquisaSonda(termo: string): string {
  const limpo = encodeURIComponent(termo.trim())
  const url = `${BASE}/delivery/busca/${limpo}`
  garantirUrlPermitida(url, ROTAS_PROIBIDAS_SONDA)
  return url
}

export function extrairCategoriasDoSitemapSonda(xml: string): string[] {
  const vistos = new Set<string>()
  const urls: string[] = []
  for (const match of xml.matchAll(/<loc>(https:\/\/www\.sondadelivery\.com\.br\/delivery\/categoria\/[^<]+)<\/loc>/gi)) {
    const url = match[1]?.trim()
    if (!url || vistos.has(url)) continue
    vistos.add(url)
    urls.push(url)
  }
  return urls
}

function mapaLinksProdutosSonda(html: string): Map<string, string> {
  const links = new Map<string, string>()
  for (const match of html.matchAll(/href="(\/delivery\/produto\/[^"]+?\/(\d+))"/gi)) {
    const caminho = match[1]
    const sku = match[2]
    if (caminho && sku && !links.has(sku)) {
      links.set(sku, new URL(caminho, BASE).toString())
    }
  }
  return links
}

function decodificarBasico(texto: string): string {
  return texto
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .trim()
}

/**
 * Extrai ofertas públicas da grade SSR do Sonda Delivery (bloco gtag view_item_list e fallback ViewItemAnalytics).
 */
export function extrairProdutosSonda(html: string): OfertaColetada[] {
  const linksPorSku = mapaLinksProdutosSonda(html)
  const ofertas: OfertaColetada[] = []
  const vistos = new Set<string>()

  const regexItemGtag = /item_id:\s*"([^"]+)"[\s\S]*?item_name:\s*"([^"]+)"[\s\S]*?price:\s*([0-9]+(?:\.[0-9]+)?)/g
  for (const match of html.matchAll(regexItemGtag)) {
    const sku = match[1]?.trim()
    const nome = decodificarBasico(match[2] ?? "")
    const preco = Number(match[3])
    if (!sku || !nome || !Number.isFinite(preco) || preco <= 0 || vistos.has(sku)) continue
    vistos.add(sku)
    ofertas.push({
      codigoExterno: sku,
      nome,
      url: linksPorSku.get(sku) ?? `${BASE}/delivery/produto/${sku}`,
      precoCentavos: reaisParaCentavos(preco),
    })
  }

  if (ofertas.length > 0) return ofertas

  const regexAnalytics = /ViewItemAnalytics\(\s*([0-9]+(?:\.[0-9]+)?)\s*,\s*(?:&#39;|')(\d+)(?:&#39;|')\s*,\s*(?:&#39;|')([^'&]+)(?:&#39;|')/g
  for (const match of html.matchAll(regexAnalytics)) {
    const preco = Number(match[1])
    const sku = match[2]?.trim()
    const nome = decodificarBasico(match[3] ?? "")
    if (!sku || !nome || !Number.isFinite(preco) || preco <= 0 || vistos.has(sku)) continue
    vistos.add(sku)
    ofertas.push({
      codigoExterno: sku,
      nome,
      url: linksPorSku.get(sku) ?? `${BASE}/delivery/produto/${sku}`,
      precoCentavos: reaisParaCentavos(preco),
    })
  }

  return ofertas
}

export const adaptadorSonda: AdaptadorMercado = {
  codigo: "SONDA",
  async listarUrls(fetchFn) {
    try {
      const xml = await buscarTextoPublico(fetchFn, `${BASE}/sitemap.xml`)
      const doSitemap = extrairCategoriasDoSitemapSonda(xml)
      if (doSitemap.length > 0) return doSitemap
    } catch {
      // usa categorias padrão se o sitemap estiver temporariamente indisponível
    }
    return CATEGORIAS_PADRAO_SONDA.map((caminho) => `${BASE}${caminho}`)
  },
  async lerOfertas(fetchFn, url) {
    garantirUrlPermitida(url, ROTAS_PROIBIDAS_SONDA)
    const html = await buscarTextoPublico(fetchFn, url)
    const ofertas = extrairProdutosSonda(html)
    if (ofertas.length === 0) {
      const buscaVazia = /nenhum produto encontrado|não encontramos resultados/i.test(html)
      if (!buscaVazia) {
        throw new ErroParserMercado(url, "grade de produtos do Sonda não encontrada")
      }
    }
    return ofertas
  },
}
