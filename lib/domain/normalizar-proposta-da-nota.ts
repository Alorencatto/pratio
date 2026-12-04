import type { RespostaNotaIA } from "@/lib/integrations/ia/contratos"

type UnidadeNota = "G" | "KG" | "ML" | "L" | "UN"

const UNIDADES: Record<string, UnidadeNota> = {
  G: "G",
  GR: "G",
  GRAMA: "G",
  GRAMAS: "G",
  KG: "KG",
  KILO: "KG",
  QUILO: "KG",
  QUILOS: "KG",
  ML: "ML",
  MILILITRO: "ML",
  MILILITROS: "ML",
  L: "L",
  LT: "L",
  LITRO: "L",
  LITROS: "L",
  UN: "UN",
  UND: "UN",
  UNID: "UN",
  UNIDADE: "UN",
  UNIDADES: "UN",
  PC: "UN",
  PÇ: "UN",
  PCS: "UN",
}

function textoOuNulo(valor: unknown): string | null {
  if (valor === null || valor === undefined) return null
  if (typeof valor !== "string" && typeof valor !== "number") return null
  const texto = String(valor).trim()
  return texto.length > 0 ? texto.slice(0, 160) : null
}

function numeroOuNulo(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") return null
  if (typeof valor === "number") {
    return Number.isFinite(valor) ? valor : null
  }
  if (typeof valor !== "string") return null
  const limpo = valor.trim().replace(/\s/g, "").replace(",", ".")
  if (!limpo) return null
  const numero = Number(limpo)
  return Number.isFinite(numero) ? numero : null
}

function unidadeOuNulo(valor: unknown): UnidadeNota | null {
  const texto = textoOuNulo(valor)
  if (!texto) return null
  return UNIDADES[texto.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")] ?? null
}

/** Aceita centavos inteiros ou reais com decimais/vírgula. */
export function centavosDaProposta(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === "") return null
  if (typeof valor === "number") {
    if (!Number.isFinite(valor) || valor <= 0) return null
    if (!Number.isInteger(valor)) return Math.round(valor * 100)
    return valor
  }
  if (typeof valor !== "string") return null
  const soDigitos = valor.trim().replace(/[^\d.,]/g, "")
  if (!soDigitos) return null

  // "1.234,56" (BR) ou "12,99" → reais; "12.99" → reais; "1299" → centavos.
  const emReais = /[.,]\d{1,2}$/.test(soDigitos)
  const normalizado = soDigitos.includes(",")
    ? Number(soDigitos.replace(/\./g, "").replace(",", "."))
    : emReais
      ? Number(soDigitos)
      : Number(soDigitos.replace(/\./g, ""))

  if (!Number.isFinite(normalizado) || normalizado <= 0) return null
  return emReais ? Math.round(normalizado * 100) : Math.round(normalizado)
}

export function dataDaProposta(valor: unknown): string | null {
  const texto = textoOuNulo(valor)
  if (!texto) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) return texto
  const br = texto.match(/^(\d{2})[\/\-.](\d{2})[\/\-.](\d{4})$/)
  if (br) return `${br[3]}-${br[2]}-${br[1]}`
  const iso = texto.match(/^(\d{4})[\/\-.](\d{2})[\/\-.](\d{2})$/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  return null
}

/** Extrai o primeiro objeto/array JSON de respostas com markdown ou texto ao redor. */
export function extrairJsonDaResposta(conteudo: string): unknown {
  const limpo = conteudo
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim()

  try {
    return JSON.parse(limpo)
  } catch {
    /* tenta recortar */
  }

  const objetoInicio = limpo.indexOf("{")
  const objetoFim = limpo.lastIndexOf("}")
  if (objetoInicio >= 0 && objetoFim > objetoInicio) {
    try {
      return JSON.parse(limpo.slice(objetoInicio, objetoFim + 1))
    } catch {
      /* tenta array */
    }
  }

  const arrayInicio = limpo.indexOf("[")
  const arrayFim = limpo.lastIndexOf("]")
  if (arrayInicio >= 0 && arrayFim > arrayInicio) {
    return JSON.parse(limpo.slice(arrayInicio, arrayFim + 1))
  }

  throw new SyntaxError("JSON inválido")
}

function campo(registro: Record<string, unknown>, ...chaves: string[]): unknown {
  for (const chave of chaves) {
    const valor = registro[chave]
    if (chave in registro && valor !== null && valor !== undefined && valor !== "") {
      return valor
    }
  }
  return null
}

function normalizarItem(bruto: unknown): RespostaNotaIA["itens"][number] | null {
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) return null
  const item = bruto as Record<string, unknown>
  const descricao = textoOuNulo(campo(item, "descricao", "nome", "produto", "descricaoProduto"))
  if (!descricao) return null

  const quantidade = numeroOuNulo(campo(item, "quantidade", "qtd", "qtde", "quantidadeTotal"))
  const unidade = unidadeOuNulo(campo(item, "unidade", "un", "unidadeMedida"))
  const precoTotalCentavos = centavosDaProposta(
    campo(item, "precoTotalCentavos", "precoCentavos", "precoTotal", "preco", "valor", "total", "precoReais"),
  )
  const embalagemQuantidade = numeroOuNulo(
    campo(item, "embalagemQuantidade", "tamanhoEmbalagem", "conteudoQuantidade"),
  )
  const embalagemUnidade = unidadeOuNulo(
    campo(item, "embalagemUnidade", "tamanhoUnidade", "conteudoUnidade"),
  )

  return {
    descricao,
    quantidade: quantidade !== null && quantidade > 0 ? quantidade : null,
    unidade,
    precoTotalCentavos: precoTotalCentavos !== null && precoTotalCentavos > 0 ? precoTotalCentavos : null,
    embalagemQuantidade: embalagemQuantidade !== null && embalagemQuantidade > 0 ? embalagemQuantidade : null,
    embalagemUnidade,
  }
}

/**
 * Converte formatos comuns de modelos de visão no contrato RespostaNotaIA.
 * Descarta linhas sem descrição; não inventa itens.
 */
export function normalizarPropostaDaNota(bruto: unknown): RespostaNotaIA {
  const raiz = Array.isArray(bruto)
    ? { itens: bruto }
    : bruto && typeof bruto === "object"
      ? (bruto as Record<string, unknown>)
      : {}

  const estabelecimento = textoOuNulo(
    campo(raiz, "estabelecimento", "loja", "mercado", "nomeEstabelecimento", "razaoSocial"),
  )
  const data = dataDaProposta(campo(raiz, "data", "dataCompra", "dataEmissao", "emissao"))
  const lista = campo(raiz, "itens", "items", "produtos", "linhas", "lista")
  const itensBrutos = Array.isArray(lista) ? lista : []

  return {
    estabelecimento,
    data,
    itens: itensBrutos
      .map(normalizarItem)
      .filter((item): item is RespostaNotaIA["itens"][number] => item !== null)
      .slice(0, 50),
  }
}
