import { reaisParaCentavos } from "@/lib/domain/preco-mercado"
import { ROTAS_PROIBIDAS_TENDA } from "@/lib/domain/robots-mercado"

import { buscarTextoPublico } from "./http-mercado"
import {
  ErroParserMercado,
  tamanhoDaPaginaSeNecessario,
  type AdaptadorMercado,
  type FetchMercado,
  type OfertaColetada,
} from "./tipos"

const SITEMAP = "https://www.tendaatacado.com.br/google-sitemap/sitemap-produtos.xml"
const ZIP_SALTO = "https://api.tendaatacado.com.br/api/public/branch/zip/13324240"
const CEP_EXIGIDO = /informe seu cep para visualizar o pre[cç]o/i

export function extrairUrlsSitemapTenda(xml: string): string[] {
  return [...xml.matchAll(/https:\/\/www\.tendaatacado\.com\.br\/produto\/[^<\s"]+/g)].map((m) => m[0]!.trim())
}

export function extrairOfertaTenda(html: string, url: string): OfertaColetada | null {
  const nome =
    html.match(/<h1[^>]*>([^<]+)<\/h1>/i)?.[1]?.trim()
    ?? html.match(/"name"\s*:\s*"([^"]+)"/)?.[1]
  const precoTexto =
    html.match(/itemProp="price"\s+content="([^"]+)"/i)?.[1]
    ?? html.match(/"price"\s*:\s*([0-9]+(?:\.[0-9]+)?)/)?.[1]
  const sku = html.match(/itemProp="sku"\s+content="([^"]+)"/i)?.[1]
    ?? html.match(/"sku"\s*:\s*"([^"]+)"/)?.[1]
    ?? url
  if (!nome || !precoTexto) return null
  const preco = Number(precoTexto)
  if (!Number.isFinite(preco) || preco <= 0) return null
  const oferta: OfertaColetada = { codigoExterno: sku, nome, url, precoCentavos: reaisParaCentavos(preco) }
  const tamanhoPagina = tamanhoDaPaginaSeNecessario(nome, html, url)
  return tamanhoPagina ? { ...oferta, tamanhoPagina } : oferta
}

export function tendaExigeCepParaPreco(html: string): boolean {
  return CEP_EXIGIDO.test(html)
}

type LojaTenda = { id?: number; name?: string; address?: { city?: string; addressLine1?: string } }

async function confirmarLojaSalto(fetchFn: FetchMercado): Promise<void> {
  const bruto = await buscarTextoPublico(fetchFn, ZIP_SALTO, ROTAS_PROIBIDAS_TENDA)
  let lojas: LojaTenda[]
  try {
    lojas = JSON.parse(bruto) as LojaTenda[]
  } catch {
    throw new Error("O Tenda não devolveu a lista pública de lojas para o CEP de Salto.")
  }
  const salto = lojas.find((loja) => loja.name === "Salto" && loja.address?.city === "Salto")
  if (!salto) {
    throw new Error("Não foi possível fixar a loja Tenda de Salto pelo CEP público.")
  }
}

export const adaptadorTenda: AdaptadorMercado = {
  codigo: "TENDA",
  async listarUrls(fetchFn) {
    await confirmarLojaSalto(fetchFn)
    const xml = await buscarTextoPublico(fetchFn, SITEMAP, ROTAS_PROIBIDAS_TENDA)
    return [...new Set(extrairUrlsSitemapTenda(xml))]
  },
  async lerOfertas(fetchFn, url) {
    const html = await buscarTextoPublico(fetchFn, url, ROTAS_PROIBIDAS_TENDA)
    if (tendaExigeCepParaPreco(html)) {
      throw new Error("O Tenda só mostra o preço regional depois do CEP, e a sessão anônima não fixa Salto.")
    }
    const oferta = extrairOfertaTenda(html, url)
    if (!oferta) throw new ErroParserMercado(url)
    return [oferta]
  },
}
