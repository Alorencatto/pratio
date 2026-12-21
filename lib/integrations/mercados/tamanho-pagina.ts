import {
  extrairTamanhoDoPacote,
  tamanhoFisicoDe,
  unidadesDeclaradasNoNome,
  type TamanhoPacoteMercado,
} from "@/lib/domain/tamanho-pacote-mercado"

const UNIDADES_SCHEMA: Record<string, string> = {
  GRM: "g",
  KGM: "kg",
  MLT: "ml",
  LTR: "l",
  G: "g",
  KG: "kg",
  ML: "ml",
  L: "l",
}

const ATRIBUTOS_TAMANHO = new Set([
  "weight",
  "size",
  "netweight",
  "weightvalue",
  "product:weight",
  "product:weight:value",
  "product:weight:units",
])

function decodificarHtml(texto: string): string {
  return texto
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number.parseInt(dec, 10)))
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&ordm;/gi, "º")
    .replace(/&ecirc;/gi, "ê")
    .replace(/&aacute;/gi, "á")
    .replace(/&eacute;/gi, "é")
}

function valorLegivel(valor: unknown): string | null {
  if (typeof valor === "string") return valor.trim()
  if (typeof valor === "number" && Number.isFinite(valor)) return String(valor)
  if (!valor || typeof valor !== "object") return null
  const objeto = valor as Record<string, unknown>
  const numero = objeto.value ?? objeto.maxValue ?? objeto.minValue
  if (numero === undefined || numero === null) return null
  const unidadeBruta = String(objeto.unitText ?? objeto.unitCode ?? objeto.unit ?? "").trim()
  const unidade = UNIDADES_SCHEMA[unidadeBruta.toUpperCase()] ?? UNIDADES_SCHEMA[unidadeBruta.toUpperCase().replace(/\./g, "")] ?? unidadeBruta
  return unidade ? `${String(numero)} ${unidade}` : String(numero)
}

function objetosDeProduto(valor: unknown, destaque: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(valor)) {
    for (const item of valor) objetosDeProduto(item, destaque)
    return destaque
  }
  if (!valor || typeof valor !== "object") return destaque
  const objeto = valor as Record<string, unknown>
  const tipo = objeto["@type"]
  const ehProduto = tipo === "Product" || (Array.isArray(tipo) && tipo.includes("Product"))
  if (ehProduto) destaque.push(objeto)
  if (objeto["@graph"] !== undefined) objetosDeProduto(objeto["@graph"], destaque)
  for (const chave of ["mainEntity", "itemListElement"]) {
    if (objeto[chave] !== undefined) objetosDeProduto(objeto[chave], destaque)
  }
  return destaque
}

function tamanhosDeJsonLd(html: string): string[] {
  const resultados: string[] = []
  for (const encontrado of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    const bruto = encontrado[1]?.trim()
    if (!bruto) continue
    try {
      const json = JSON.parse(bruto) as unknown
      for (const produto of objetosDeProduto(json)) {
        for (const chave of ["weight", "size", "netWeight"]) {
          const texto = valorLegivel(produto[chave])
          if (texto) resultados.push(texto)
        }
      }
    } catch {
      // JSON-LD quebrado não impede os outros seletores públicos.
    }
  }
  return resultados
}

function atributosDaTag(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  for (const encontrado of tag.matchAll(/([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"|([a-zA-Z_:][\w:.-]*)\s*=\s*'([^']*)'/g)) {
    const nome = (encontrado[1] ?? encontrado[3] ?? "").toLowerCase()
    if (!nome) continue
    attrs[nome] = decodificarHtml(encontrado[2] ?? encontrado[4] ?? "")
  }
  return attrs
}

function tamanhosDeMeta(html: string): string[] {
  const resultados: string[] = []
  for (const encontrado of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = atributosDaTag(encontrado[0])
    const chave = (attrs.itemprop ?? attrs.property ?? attrs.name ?? "").toLowerCase()
    if (!ATRIBUTOS_TAMANHO.has(chave)) continue
    if (attrs.content) resultados.push(attrs.content)
  }
  return resultados
}

function tamanhosDeEspecificacoes(html: string): string[] {
  const resultados: string[] = []
  const rotulo = String.raw`peso(?:\s+(?:l[ií]quido|drenado|escorrido))?|conte[uú]do(?:\s+(?:l[ií]quido|da embalagem))?|tamanho`
  const numero = String.raw`\d+(?:[.,]\d+)?\s*(?:kg|gr?|gramas?|ml|mililitros?|l|lt|litros?)\b`
  const json = new RegExp(`"name"\\s*:\\s*"(${rotulo})"[^}]{0,160}?"value"\\s*:\\s*"([^"]{1,80})"`, "gi")
  for (const encontrado of html.matchAll(json)) {
    const valor = decodificarHtml(encontrado[2] ?? "").trim()
    if (extrairTamanhoDoPacote(valor)) resultados.push(`${encontrado[1]} ${valor}`)
  }
  const propriedade = new RegExp(`"(Peso(?:\\s+(?:L[ií]quido|Drenado))?|Conte[uú]do)"\\s*:\\s*"([^"]{1,80})"`, "gi")
  for (const encontrado of html.matchAll(propriedade)) {
    const valor = decodificarHtml(encontrado[2] ?? "").trim()
    if (extrairTamanhoDoPacote(valor)) resultados.push(`${encontrado[1]} ${valor}`)
  }
  const visivel = new RegExp(
    `(${rotulo})\\s*:?\\s*(?:<[^>]+>\\s*){0,3}(?:Peso\\s+drenado\\s*:?\\s*)?(${numero})`,
    "gi",
  )
  for (const encontrado of html.matchAll(visivel)) {
    const rotuloAchado = decodificarHtml(encontrado[1] ?? "").trim()
    const numeroAchado = decodificarHtml(encontrado[2] ?? "").trim()
    if (!numeroAchado) continue
    resultados.push(/drenado/i.test(rotuloAchado) ? `peso drenado ${numeroAchado}` : `${rotuloAchado} ${numeroAchado}`)
  }
  return resultados
}

function descricaoPublica(html: string): string | null {
  for (const encontrado of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = atributosDaTag(encontrado[0])
    const chave = (attrs.name ?? attrs.property ?? "").toLowerCase()
    if (chave === "description" || chave === "og:description") return attrs.content ?? null
  }
  return null
}

function tituloPublico(html: string): string | null {
  for (const encontrado of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = atributosDaTag(encontrado[0])
    if ((attrs.property ?? attrs.name ?? "").toLowerCase() === "og:title" && attrs.content) return attrs.content
  }
  const titulo = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
  return titulo ? decodificarHtml(titulo).trim() : null
}

function tamanhoDaUrl(url: string, html: string): string | null {
  let caminho: string
  try {
    caminho = decodeURIComponent(new URL(url).pathname)
  } catch {
    caminho = url
  }
  const legivel = caminho
    .replace(/\.html?$/i, "")
    .replace(/[-_+/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (!legivel) return null
  const daUrl = extrairTamanhoDoPacote(legivel)
  if (!daUrl) return null
  if (!tamanhoFisicoDe(daUrl)) return null
  const titulo = tituloPublico(html)
  const unidade = titulo ? unidadesDeclaradasNoNome(titulo) : null
  const textoDaUrl = unidade && !/com\s+\d+\s+unidades?/i.test(daUrl.texto)
    ? `${daUrl.texto} com ${unidade} Unidades`
    : daUrl.texto
  return extrairTamanhoDoPacote(textoDaUrl) ? textoDaUrl : null
}

function validarCandidato(candidato: string | null): TamanhoPacoteMercado | null {
  if (!candidato) return null
  return extrairTamanhoDoPacote(candidato)
}

/** Indica que o nome sozinho não traz massa/volume e a página pública deve ser consultada. */
export function nomePrecisaDeTamanhoDaPagina(nome: string): boolean {
  return !tamanhoFisicoDe(extrairTamanhoDoPacote(nome))
}

/**
 * Extrai o texto de tamanho legível na página pública (JSON-LD, meta tags, especificações,
 * descrição ou slug da URL). Não executa JavaScript nem acessa área autenticada.
 */
export function extrairTamanhoDaPaginaPublica(html: string, url?: string): string | null {
  const candidatos = [
    ...tamanhosDeJsonLd(html),
    ...tamanhosDeMeta(html),
    ...tamanhosDeEspecificacoes(html),
    descricaoPublica(html),
  ]
  const tamanhos = candidatos
    .map(validarCandidato)
    .filter((tamanho): tamanho is TamanhoPacoteMercado => tamanho !== null)
  if (url) {
    const daUrl = validarCandidato(tamanhoDaUrl(url, html))
    if (daUrl) tamanhos.push(daUrl)
  }
  const fisico = tamanhos.find((tamanho) => tamanhoFisicoDe(tamanho))
  if (fisico) return fisico.texto
  return tamanhos[0]?.texto ?? null
}
