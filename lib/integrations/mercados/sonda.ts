import { reaisParaCentavos } from "@/lib/domain/preco-mercado"
import { ROTAS_PROIBIDAS_SONDA, garantirUrlPermitida } from "@/lib/domain/robots-mercado"

import { buscarTextoPublico, esperar } from "./http-mercado"
import {
  ErroParserMercado,
  PAUSA_ENTRE_REQUISICOES_MS,
  UA_MERCADO,
  type AdaptadorMercado,
  type ContextoLeituraMercado,
  type FetchMercado,
  type OfertaColetada,
} from "./tipos"

const BASE = "https://www.sondadelivery.com.br"
const MAX_PAGINAS_SONDA = 20
const CAMPO_CEP = "ctl00$uscLogin$ucDisponibilidadeEntrega$txtCep"
const BOTAO_CEP = "ctl00$uscLogin$ucDisponibilidadeEntrega$btnOk"

export const CATEGORIAS_PADRAO_SONDA = [
  "/delivery/categoria/Mercearia-l",
  "/delivery/categoria/Basica",
  "/delivery/categoria/Bebidas2",
  "/delivery/categoria/Limpeza",
] as const

const LOJAS_SONDA_POR_CEP: Record<string, { slug: string; afiliacao: string }> = {
  "13323000": { slug: "salto1", afiliacao: "Salto 1" },
  "13327300": { slug: "salto2", afiliacao: "Salto 2" },
}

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

export function lojaSondaDoCep(cep: string): { slug: string; afiliacao: string } | null {
  return LOJAS_SONDA_POR_CEP[cep.replace(/\D/g, "")] ?? null
}

export function urlDaLojaSonda(url: string, slug: string): string {
  const destino = new URL(url, BASE)
  destino.pathname = destino.pathname.replace(/^\/(?:delivery|salto1|salto2)(?=\/|$)/, `/${slug}`)
  garantirUrlPermitida(destino.toString(), ROTAS_PROIBIDAS_SONDA)
  return destino.toString()
}

export function proximaPaginaSonda(html: string, urlAtual: string): string | null {
  const href =
    html.match(/id="ctl00_conteudo_linkPaginaProxima"[^>]*href="([^"]+)"/i)?.[1]
    ?? html.match(/href="([^"]+)"[^>]*id="ctl00_conteudo_linkPaginaProxima"/i)?.[1]
  if (!href) return null
  const url = new URL(href, urlAtual).toString()
  garantirUrlPermitida(url, ROTAS_PROIBIDAS_SONDA)
  return url
}

export function afiliacaoSonda(html: string): string | null {
  const afiliacoes = [...new Set(
    [...html.matchAll(/affiliation:\s*"([^"]+)"/g)].map((match) => match[1]?.trim()).filter(Boolean),
  )]
  return afiliacoes.length === 1 ? afiliacoes[0]! : null
}

function mapaLinksProdutosSonda(html: string): Map<string, string> {
  const links = new Map<string, string>()
  for (const match of html.matchAll(/href="(\/(?:delivery|salto1|salto2)\/produto\/[^"]+?\/(\d+))"/gi)) {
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

function blocoListaSonda(html: string): string {
  const inicio = html.search(/gtag\(\s*["']event["']\s*,\s*["']view_item_list["']/i)
  return inicio >= 0 ? html.slice(inicio) : html
}

/**
 * Extrai ofertas públicas da grade SSR do Sonda (bloco gtag view_item_list).
 * Ignora o template JavaScript cujo item_id não é numérico.
 */
export function extrairProdutosSonda(html: string): OfertaColetada[] {
  const linksPorSku = mapaLinksProdutosSonda(html)
  const ofertas: OfertaColetada[] = []
  const vistos = new Set<string>()

  const regexItemGtag = /item_id:\s*"(\d+)"[\s\S]*?item_name:\s*"([^"]+)"[\s\S]*?price:\s*([0-9]+(?:\.[0-9]+)?)/g
  for (const match of blocoListaSonda(html).matchAll(regexItemGtag)) {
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

function fetchComSessaoSonda(fetchFn: FetchMercado): FetchMercado {
  let cookie = ""
  return async (url, init) => {
    const headers = new Headers(init?.headers)
    if (cookie) headers.set("cookie", cookie)
    const resposta = await fetchFn(url, { ...init, headers })
    const recebidos = typeof resposta.headers.getSetCookie === "function" ? resposta.headers.getSetCookie() : []
    if (recebidos.length === 0) return resposta
    const mapa = new Map<string, string>()
    for (const parte of cookie.split("; ").filter(Boolean)) {
      const separador = parte.indexOf("=")
      if (separador > 0) mapa.set(parte.slice(0, separador), parte.slice(separador + 1))
    }
    for (const linha of recebidos) {
      const par = linha.split(";")[0] ?? ""
      const separador = par.indexOf("=")
      if (separador > 0) mapa.set(par.slice(0, separador), par.slice(separador + 1))
    }
    cookie = [...mapa.entries()].map(([chave, valor]) => `${chave}=${valor}`).join("; ")
    return resposta
  }
}

function camposDoFormularioSonda(html: string): URLSearchParams {
  const campos = new URLSearchParams()
  for (const match of html.matchAll(/<input\b([^>]*)>/gi)) {
    const attrs = match[1] ?? ""
    const nome = attrs.match(/\bname="([^"]+)"/i)?.[1]
    if (!nome) continue
    const tipo = attrs.match(/\btype="([^"]+)"/i)?.[1]?.toLowerCase() ?? "text"
    if (tipo === "submit" || tipo === "button" || tipo === "image" || tipo === "file") continue
    campos.set(nome, attrs.match(/\bvalue="([^"]*)"/i)?.[1] ?? "")
  }
  return campos
}

function cepFormatado(cep: string): string {
  const digitos = cep.replace(/\D/g, "")
  if (digitos.length !== 8) {
    throw new Error(`CEP de configuração inválido para o Sonda: ${cep}`)
  }
  return `${digitos.slice(0, 5)}-${digitos.slice(5)}`
}

async function postarCepSonda(fetchFn: FetchMercado, url: string, html: string, cep: string): Promise<string> {
  garantirUrlPermitida(url, ROTAS_PROIBIDAS_SONDA)
  const campos = camposDoFormularioSonda(html)
  campos.set("__EVENTTARGET", BOTAO_CEP)
  campos.set("__EVENTARGUMENT", "")
  campos.set(CAMPO_CEP, cepFormatado(cep))
  const resposta = await fetchFn(url, {
    method: "POST",
    redirect: "manual",
    headers: {
      Accept: "text/html,application/xhtml+xml",
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": UA_MERCADO,
      Referer: url,
    },
    body: campos.toString(),
    signal: AbortSignal.timeout(30_000),
  })
  if (resposta.status === 403 || resposta.status === 401) {
    throw new Error(`O mercado bloqueou o acesso público (HTTP ${resposta.status}) em ${url}.`)
  }
  if (!resposta.ok && resposta.status !== 302) {
    throw new Error(`O Sonda respondeu HTTP ${resposta.status} ao consultar o CEP de configuração.`)
  }
  const destino = resposta.headers.get("location") ?? ""
  if (destino) garantirUrlPermitida(new URL(destino, url).toString(), ROTAS_PROIBIDAS_SONDA)
  return resposta.text()
}

async function confirmarCepDeliverySonda(fetchFn: FetchMercado, url: string, cep: string): Promise<void> {
  const html = await buscarTextoPublico(fetchFn, url, ROTAS_PROIBIDAS_SONDA)
  const resposta = await postarCepSonda(fetchFn, url, html, cep)
  if (/região não atendida|não atendemos a sua região|não é atendido/i.test(resposta)) {
    throw new Error(`O Sonda não atende o CEP de configuração ${cepFormatado(cep)}.`)
  }
  if (!/região atendida|atendemos a sua região|entrega disponível/i.test(resposta)) {
    throw new Error(`O Sonda não confirmou atendimento para o CEP de configuração ${cepFormatado(cep)}.`)
  }
}

function garantirAfiliacao(html: string, esperada: string, url: string): void {
  const afiliacao = afiliacaoSonda(html)
  if (afiliacao !== esperada) {
    throw new Error(
      `A página do Sonda não mostrou a loja ${esperada} do CEP de configuração (${afiliacao ?? "loja ausente"}): ${url}`,
    )
  }
}

async function lerPaginasSonda(
  fetchFn: FetchMercado,
  urlInicial: string,
  afiliacaoEsperada: string,
): Promise<OfertaColetada[]> {
  const ofertas: OfertaColetada[] = []
  const vistos = new Set<string>()
  let url = urlInicial

  for (let pagina = 0; pagina < MAX_PAGINAS_SONDA; pagina++) {
    if (pagina > 0) await esperar(PAUSA_ENTRE_REQUISICOES_MS)
    const html = await buscarTextoPublico(fetchFn, url, ROTAS_PROIBIDAS_SONDA)
    const lote = extrairProdutosSonda(html)
    if (lote.length === 0) {
      const buscaVazia = /nenhum produto encontrado|não encontramos resultados/i.test(html)
      if (pagina === 0 && !buscaVazia) {
        throw new ErroParserMercado(url, "grade de produtos do Sonda não encontrada")
      }
      break
    }
    garantirAfiliacao(html, afiliacaoEsperada, url)
    for (const oferta of lote) {
      if (vistos.has(oferta.codigoExterno)) continue
      vistos.add(oferta.codigoExterno)
      ofertas.push(oferta)
    }
    const proxima = proximaPaginaSonda(html, url)
    if (!proxima || proxima === url) break
    url = proxima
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
  async lerOfertas(fetchFn, url, contexto?: ContextoLeituraMercado) {
    garantirUrlPermitida(url, ROTAS_PROIBIDAS_SONDA)
    const cep = contexto?.cep?.trim()
    if (!cep) {
      throw new Error("A coleta do Sonda exige o CEP de configuração da fonte.")
    }
    const sessao = fetchComSessaoSonda(fetchFn)
    const loja = lojaSondaDoCep(cep)
    if (loja) {
      return lerPaginasSonda(sessao, urlDaLojaSonda(url, loja.slug), loja.afiliacao)
    }
    await confirmarCepDeliverySonda(sessao, url, cep)
    const html = await buscarTextoPublico(sessao, url, ROTAS_PROIBIDAS_SONDA)
    const afiliacao = afiliacaoSonda(html)
    if (!afiliacao || afiliacao === "Delivery Mooca") {
      throw new Error(`O Sonda não fixou a loja do CEP de configuração ${cepFormatado(cep)}.`)
    }
    return lerPaginasSonda(sessao, url, afiliacao)
  },
}
