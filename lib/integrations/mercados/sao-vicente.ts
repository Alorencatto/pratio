import { reaisParaCentavos } from "@/lib/domain/preco-mercado"

import { buscarTextoPublico, ehUrlInexistente, esperar } from "./http-mercado"
import {
  ErroParserMercado,
  PAUSA_ENTRE_REQUISICOES_MS,
  type AdaptadorMercado,
  type FetchMercado,
  type OfertaColetada,
} from "./tipos"

const ENTIDADES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  eacute: "é",
  Eacute: "É",
  aacute: "á",
  acirc: "â",
  atilde: "ã",
  oacute: "ó",
  ocirc: "ô",
  otilde: "õ",
  uacute: "ú",
  ccedil: "ç",
  Ccedil: "Ç",
}

function decodificarHtml(texto: string): string {
  return texto.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (todo, corpo: string) => {
    if (corpo[0] === "#") {
      const codigo = corpo[1]?.toLowerCase() === "x" ? Number.parseInt(corpo.slice(2), 16) : Number.parseInt(corpo.slice(1), 10)
      return Number.isFinite(codigo) ? String.fromCodePoint(codigo) : todo
    }
    return ENTIDADES[corpo] ?? ENTIDADES[corpo.toLowerCase()] ?? todo
  })
}

const BASE = "https://www.svicente.com.br"
const TAMANHO_PAGINA_PADRAO = 20
const MAX_PAGINAS_CATEGORIA = 80

export const CATEGORIAS_SAO_VICENTE = [
  "/mercearia",
  "/hortifruti",
  "/acougue",
  "/frios-e-laticínios",
  "/padaria",
  "/bebidas",
  "/congelados",
  "/limpeza",
] as const

type ProdutoGrade = {
  id?: string
  productName?: string
  productShowFullUrl?: string
  price?: { sales?: { value?: number } }
}

function jsonDaGrade(html: string): string | null {
  const decoded = html.replace(/&quot;/g, '"').replace(/&amp;/g, "&")
  const inicio = decoded.indexOf('products="[')
  if (inicio < 0) return null
  const abre = decoded.indexOf("[", inicio)
  let profundidade = 0
  for (let i = abre; i < decoded.length; i++) {
    const c = decoded[i]
    if (c === "[") profundidade += 1
    if (c === "]") {
      profundidade -= 1
      if (profundidade === 0) return decoded.slice(abre, i + 1)
    }
  }
  return null
}

export function extrairProdutosSaoVicente(html: string): OfertaColetada[] {
  const bloco = jsonDaGrade(html)
  if (!bloco) return []
  let lista: ProdutoGrade[]
  try {
    lista = JSON.parse(bloco) as ProdutoGrade[]
  } catch {
    return []
  }
  const ofertas: OfertaColetada[] = []
  for (const item of lista) {
    const preco = item.price?.sales?.value
    if (!item.id || !item.productName || typeof preco !== "number" || preco <= 0) continue
    ofertas.push({
      codigoExterno: item.id,
      nome: decodificarHtml(item.productName),
      url: item.productShowFullUrl ? new URL(item.productShowFullUrl, BASE).toString() : `${BASE}/${item.id}`,
      precoCentavos: reaisParaCentavos(preco),
    })
  }
  return ofertas
}

/** Caminhos de subcategoria publicados no menu da loja. */
export function extrairCaminhosCategoriaSaoVicente(html: string): string[] {
  const vistos = new Set<string>()
  const caminhos: string[] = []
  for (const match of html.matchAll(/href="(\/[^"]+)" class="menudesktop-subsubcategories-list"/g)) {
    const caminho = decodificarHtml(match[1] ?? "")
    if (!caminho || vistos.has(caminho)) continue
    vistos.add(caminho)
    caminhos.push(caminho)
  }
  return caminhos
}

export function urlPesquisaSaoVicente(alimento: string): string {
  const url = new URL("/pesquisa", BASE)
  url.searchParams.set("q", alimento.trim())
  return url.toString()
}

function tamanhoDaPaginaSaoVicente(html: string, lote: number): number {
  const decoded = html.replace(/&amp;/g, "&")
  const achado = decoded.match(/[?&]sz=(\d+)/i)
  const tamanho = achado ? Number(achado[1]) : lote || TAMANHO_PAGINA_PADRAO
  return Number.isFinite(tamanho) && tamanho > 0 ? tamanho : TAMANHO_PAGINA_PADRAO
}

function urlComPaginacaoSaoVicente(url: string, start: number, tamanho: number): string {
  const pagina = new URL(url)
  pagina.searchParams.set("start", String(start))
  pagina.searchParams.set("sz", String(tamanho))
  return pagina.toString()
}

export const adaptadorSaoVicente: AdaptadorMercado = {
  codigo: "SAO_VICENTE",
  async listarUrls(fetchFn) {
    const html = await buscarTextoPublico(fetchFn, BASE)
    const descobertas = extrairCaminhosCategoriaSaoVicente(html)
    const caminhos = descobertas.length > 0 ? descobertas : [...CATEGORIAS_SAO_VICENTE]
    await esperar(PAUSA_ENTRE_REQUISICOES_MS)
    // Aquece a sessão pública; o CEP de Salto é o da loja 005 quando o site o aceitar.
    await buscarTextoPublico(fetchFn, `${BASE}/lojas`)
    await esperar(PAUSA_ENTRE_REQUISICOES_MS)
    return caminhos.map((categoria) => new URL(categoria, BASE).toString())
  },
  async lerOfertas(fetchFn, url) {
    return lerCategoriaSaoVicente(fetchFn, url)
  },
}

/** Lê a grade pública, inclusive as páginas seguintes da categoria ou da pesquisa. */
export async function lerCategoriaSaoVicente(fetchFn: FetchMercado, url: string): Promise<OfertaColetada[]> {
  const ofertas: OfertaColetada[] = []
  const vistos = new Set<string>()
  let paginaUrl = url
  let start = 0

  for (let pagina = 0; pagina < MAX_PAGINAS_CATEGORIA; pagina++) {
    if (pagina > 0) await esperar(PAUSA_ENTRE_REQUISICOES_MS)
    let html: string
    try {
      html = await buscarTextoPublico(fetchFn, paginaUrl)
    } catch (erro) {
      if (pagina > 0 && ehUrlInexistente(erro)) break
      throw erro
    }
    const lote = extrairProdutosSaoVicente(html)
    if (lote.length === 0) {
      if (pagina === 0 && !html.includes('products="[')) {
        throw new ErroParserMercado(paginaUrl, "grade de produtos não encontrada")
      }
      break
    }
    let novos = 0
    for (const oferta of lote) {
      if (vistos.has(oferta.codigoExterno)) continue
      vistos.add(oferta.codigoExterno)
      ofertas.push(oferta)
      novos += 1
    }
    if (novos === 0) break
    const tamanho = tamanhoDaPaginaSaoVicente(html, lote.length)
    if (lote.length < tamanho) break
    start += lote.length
    paginaUrl = urlComPaginacaoSaoVicente(url, start, tamanho)
  }

  return ofertas
}
