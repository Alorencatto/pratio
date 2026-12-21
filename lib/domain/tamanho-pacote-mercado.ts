import { paraUnidadeBase, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"

export type TamanhoPacoteMercado = {
  quantidade: number
  unidade: UnidadeDeEntrada
  quantidadeBase: number
  unidadeBase: UnidadeBase
  texto: string
}

const NUMERO = String.raw`\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:[.,]\d+)?`
const UNIDADE_FISICA = String.raw`quilogramas?|gramas?|mililitros?|litros?|kg|gr|ml|lt|g|l`
const PADRAO_FISICO = new RegExp(`(${NUMERO})\\s*(${UNIDADE_FISICA})\\b`, "gi")
const PADRAO_MULTIPLICADOR_ANTES = new RegExp(
  `(\\d+)\\s*(?:(?:un|und|unid|unidades?)\\.?\\s*)?[x×]\\s*((?:${NUMERO})\\s*(?:${UNIDADE_FISICA}))\\b`,
  "gi",
)
const PADRAO_MULTIPLICADOR_DEPOIS = new RegExp(
  `((?:${NUMERO})\\s*(?:${UNIDADE_FISICA}))\\s*[x×]\\s*(\\d+)\\s*(?:(?:un|und|unid|unidades?)\\.?)?\\b`,
  "gi",
)
const PADRAO_CONTAGEM_COM = /(?:com|c\/|cont[eé]m|contendo)\s*(\d+)\s*(?:unidades?|unid(?:ades?)?|un|und|p(?:ç|cs?|eças?)|itens?)\b/gi
const PADRAO_CONTAGEM_SOLTA = /(\d+)\s*(?:unidades?|unid(?:ades?)?|un|und)\b/gi
const PADRAO_PCT = new RegExp(
  `\\b(?:pct\\.?|pacote)\\s*(${NUMERO})\\b(?!\\s*(?:${UNIDADE_FISICA}|un|und|unidades?))`,
  "i",
)
const PADRAO_DRENADO = /(peso\s+drenado|drenado|peso\s+l[ií]quido|conte[uú]do\s+l[ií]quido|peso\s+escorrido)/i

const UNIDADE_DE: Record<string, UnidadeDeEntrada> = {
  kg: "KG",
  quilograma: "KG",
  quilogramas: "KG",
  g: "G",
  gr: "G",
  grama: "G",
  gramas: "G",
  ml: "ML",
  mililitro: "ML",
  mililitros: "ML",
  l: "L",
  lt: "L",
  litro: "L",
  litros: "L",
}

type AchadoFisico = {
  quantidade: number
  unidade: UnidadeDeEntrada
  quantidadeBase: number
  unidadeBase: UnidadeBase
  inicio: number
  fim: number
  texto: string
}

function numeroDe(texto: string): number {
  const limpo = texto.trim()
  const normalizado = limpo.includes(",")
    ? limpo.replace(/\./g, "").replace(",", ".")
    : /^\d{1,3}(?:\.\d{3})+$/.test(limpo)
      ? limpo.replace(/\./g, "")
      : limpo
  return Number(normalizado)
}

function unidadeDe(bruto: string): UnidadeDeEntrada | null {
  return UNIDADE_DE[bruto.toLowerCase()] ?? null
}

function unidadeBaseDe(unidade: UnidadeDeEntrada): UnidadeBase {
  return unidade === "KG" ? "G" : unidade === "L" ? "ML" : unidade
}

function dimensao(unidade: UnidadeDeEntrada): "MASSA" | "VOLUME" | "UN" {
  if (unidade === "KG" || unidade === "G") return "MASSA"
  if (unidade === "L" || unidade === "ML") return "VOLUME"
  return "UN"
}

function criarTamanho(quantidade: number, unidade: UnidadeDeEntrada, texto: string): TamanhoPacoteMercado | null {
  if (!Number.isFinite(quantidade) || quantidade <= 0) return null
  try {
    const quantidadeBase = paraUnidadeBase(quantidade, unidade)
    return {
      quantidade,
      unidade,
      quantidadeBase,
      unidadeBase: unidadeBaseDe(unidade),
      texto,
    }
  } catch {
    return null
  }
}

function acharFisicos(texto: string): AchadoFisico[] {
  const achados: AchadoFisico[] = []
  for (const encontrado of texto.matchAll(PADRAO_FISICO)) {
    const quantidade = numeroDe(encontrado[1] ?? "")
    const unidade = unidadeDe(encontrado[2] ?? "")
    if (!unidade || !Number.isFinite(quantidade) || quantidade <= 0) continue
    achados.push({
      quantidade,
      unidade,
      quantidadeBase: paraUnidadeBase(quantidade, unidade),
      unidadeBase: unidadeBaseDe(unidade),
      inicio: encontrado.index ?? 0,
      fim: (encontrado.index ?? 0) + encontrado[0].length,
      texto: encontrado[0]!.trim(),
    })
  }
  return achados
}

function contarUnidadesDepois(texto: string, posicaoFim: number): number | null {
  const sufixo = texto.slice(posicaoFim)
  const encontrado = [...sufixo.matchAll(PADRAO_CONTAGEM_COM)].at(-1)
  if (!encontrado?.[1]) return null
  const quantidade = Number(encontrado[1])
  return Number.isInteger(quantidade) && quantidade > 1 ? quantidade : null
}

function tamanhoDrenado(texto: string): TamanhoPacoteMercado | null {
  const marcador = PADRAO_DRENADO.exec(texto)
  if (!marcador) return null
  const inicio = (marcador.index ?? 0) + marcador[0].length
  const sufixo = texto.slice(inicio)
  const fisicos = acharFisicos(sufixo)
  const fisico = fisicos[0]
  if (!fisico) return null
  const multiplicador = contarUnidadesDepois(sufixo, fisico.fim)
  const quantidade = fisico.quantidade * (multiplicador ?? 1)
  return criarTamanho(quantidade, fisico.unidade, `${marcador[0]} ${fisico.texto}`)
}

function tamanhoComX(texto: string): TamanhoPacoteMercado | null {
  const candidatos: { inicio: number; quantidade: number; unidade: UnidadeDeEntrada; texto: string }[] = []
  for (const encontrado of texto.matchAll(PADRAO_MULTIPLICADOR_ANTES)) {
    const multiplicador = Number(encontrado[1])
    const parte = acharFisicos(encontrado[2] ?? "")[0]
    if (!parte || !Number.isInteger(multiplicador) || multiplicador <= 0 || multiplicador > 1000) continue
    candidatos.push({
      inicio: encontrado.index ?? 0,
      quantidade: parte.quantidade * multiplicador,
      unidade: parte.unidade,
      texto: encontrado[0]!.trim(),
    })
  }
  for (const encontrado of texto.matchAll(PADRAO_MULTIPLICADOR_DEPOIS)) {
    const multiplicador = Number(encontrado[2])
    const parte = acharFisicos(encontrado[1] ?? "")[0]
    if (!parte || !Number.isInteger(multiplicador) || multiplicador <= 0 || multiplicador > 1000) continue
    candidatos.push({
      inicio: encontrado.index ?? 0,
      quantidade: parte.quantidade * multiplicador,
      unidade: parte.unidade,
      texto: encontrado[0]!.trim(),
    })
  }
  candidatos.sort((a, b) => a.inicio - b.inicio)
  const escolhido = candidatos[0]
  return escolhido ? criarTamanho(escolhido.quantidade, escolhido.unidade, escolhido.texto) : null
}

function somarFisicosComMais(texto: string, fisicos: AchadoFisico[]): TamanhoPacoteMercado | null {
  if (fisicos.length < 2 || !texto.includes("+")) return null
  const primeiraDimensao = dimensao(fisicos[0]!.unidade)
  for (let i = 1; i < fisicos.length; i++) {
    const anterior = fisicos[i - 1]!
    const atual = fisicos[i]!
    if (dimensao(atual.unidade) !== primeiraDimensao) return null
    if (!texto.slice(anterior.fim, atual.inicio).includes("+")) return null
  }
  const quantidadeBase = fisicos.reduce((total, item) => total + item.quantidadeBase, 0)
  const unidade = primeiraDimensao === "MASSA" ? "G" : "ML"
  const textoOriginal = fisicos.map((item) => item.texto).join(" + ")
  return criarTamanho(quantidadeBase, unidade, textoOriginal)
}

/**
 * Extrai o tamanho do pacote a partir do nome ou da página.
 * Trata multipack ("350ml com 6 Unidades"), "6 x 350ml", "pct 500", peso drenado,
 * milhares/decimal brasileiro e soma explícita ("2l + 2l").
 */
export function extrairTamanhoDoPacote(texto: string): TamanhoPacoteMercado | null {
  const original = texto.trim()
  if (!original) return null

  const drenado = tamanhoDrenado(original)
  if (drenado) return drenado

  const comX = tamanhoComX(original)
  if (comX) return comX

  const fisicos = acharFisicos(original)
  if (fisicos.length > 0) {
    const soma = somarFisicosComMais(original, fisicos)
    if (soma) return soma
    const ultimo = fisicos.at(-1)!
    const multiplicador = contarUnidadesDepois(original, ultimo.fim)
    if (multiplicador) {
      const textoMultipack = `${ultimo.texto} com ${multiplicador} Unidades`
      return criarTamanho(ultimo.quantidade * multiplicador, ultimo.unidade, textoMultipack)
    }
    return criarTamanho(ultimo.quantidade, ultimo.unidade, ultimo.texto)
  }

  const pct = PADRAO_PCT.exec(original)
  if (pct?.[1]) {
    const quantidade = numeroDe(pct[1])
    if (Number.isFinite(quantidade) && quantidade > 0) {
      return criarTamanho(quantidade, quantidade >= 50 ? "G" : "UN", pct[0].trim())
    }
  }

  const contagens = [...original.matchAll(PADRAO_CONTAGEM_SOLTA)]
  const contagem = contagens.at(-1)
  if (contagem?.[1]) {
    const quantidade = Number(contagem[1])
    if (Number.isInteger(quantidade) && quantidade > 0) {
      return criarTamanho(quantidade, "UN", contagem[0].trim())
    }
  }
  return null
}

/** Indica se o nome ainda depende da página para ter tamanho físico comparável. */
export function tamanhoFisicoDe(tamanho: TamanhoPacoteMercado | null): boolean {
  return tamanho !== null && (tamanho.unidadeBase === "G" || tamanho.unidadeBase === "ML")
}

/** Conta unidades declaradas no nome (usado ao combinar com tamanho lido na página). */
export function unidadesDeclaradasNoNome(texto: string): number | null {
  const encontrado = [...texto.matchAll(PADRAO_CONTAGEM_COM)].at(-1)
  const quantidade = encontrado?.[1] ? Number(encontrado[1]) : NaN
  if (Number.isInteger(quantidade) && quantidade > 1) return quantidade
  const solto = [...texto.matchAll(PADRAO_CONTAGEM_SOLTA)].at(-1)
  const numeroSolto = solto?.[1] ? Number(solto[1]) : NaN
  return Number.isInteger(numeroSolto) && numeroSolto > 1 ? numeroSolto : null
}
