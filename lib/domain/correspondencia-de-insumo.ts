export type ConfiancaCorrespondencia = "ALTA" | "MEDIA" | "BAIXA"

/** Remove acentos e padroniza o nome para comparação. */
export function normalizarNomeDaNota(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

export type OrigemCorrespondencia = "APELIDO" | "NOME"

export type InsumoParaCorrespondencia = {
  id: string
  nome: string
}

export type ApelidoParaCorrespondencia = {
  textoNormalizado: string
  insumoId: string
  escopoFornecedor?: string
}

export type CorrespondenciaDeInsumo = {
  id: string
  nome: string
  confianca: ConfiancaCorrespondencia
  origem: OrigemCorrespondencia
}

/** Abreviações comuns em cupons fiscais brasileiros. */
const ABREVIACOES: ReadonlyMap<string, string> = new Map([
  ["FGO", "FRANGO"],
  ["FRG", "FRANGO"],
  ["PT", "PEITO"],
  ["QJO", "QUEIJO"],
  ["MUSS", "MUSSARELA"],
  ["MSC", "MUSSARELA"],
  ["LT", "LEITE"],
  ["AC", "ACUCAR"],
  ["ACR", "ACUCAR"],
  ["FZ", "FEIJAO"],
  ["ARR", "ARROZ"],
  ["BAT", "BATATA"],
  ["TOM", "TOMATE"],
  ["CEB", "CEBOLA"],
  ["ALH", "ALHO"],
  ["OLE", "OLEO"],
  ["MARG", "MARGARINA"],
  ["PRES", "PRESUNTO"],
  ["REFR", "REFRIGERANTE"],
  ["FILE", "FILE"],
  ["CX", "CAIXA"],
  ["PCT", "PACOTE"],
  ["FD", "FARDO"],
])

const TOKENS_IGNORADOS = new Set([
  "KG", "G", "ML", "L", "UN", "UND", "UNID", "PC", "PÇ", "PCT", "CX", "FD", "BDJ", "BDJA",
])

/** Normaliza e expande abreviações de cupom (reusa `normalizarNomeDaNota`). */
export function normalizarTextoDeCorrespondencia(texto: string): string {
  const base = normalizarNomeDaNota(texto)
  if (!base) return ""
  return base
    .split(" ")
    .map((parte) => ABREVIACOES.get(parte) ?? parte)
    .join(" ")
}

function tokensUteis(texto: string): string[] {
  return normalizarTextoDeCorrespondencia(texto)
    .split(" ")
    .filter((parte) => parte.length >= 2 && !TOKENS_IGNORADOS.has(parte))
}

function confiancaPorSobreposicao(pontos: number, tokensDescricao: number, tokensCadastro: number): ConfiancaCorrespondencia {
  if (pontos <= 0) return "BAIXA"
  const coberturaCadastro = pontos / Math.max(tokensCadastro, 1)
  const coberturaDescricao = pontos / Math.max(tokensDescricao, 1)
  if (coberturaCadastro >= 1 || (pontos >= 2 && coberturaDescricao >= 0.66)) return "ALTA"
  if (pontos >= 1 && (coberturaCadastro >= 0.5 || coberturaDescricao >= 0.5)) return "MEDIA"
  return "BAIXA"
}

/**
 * Casa a descrição da nota com um insumo: apelido (preferindo escopo do fornecedor) → fuzzy de nome.
 */
export function corresponderInsumoDaNota(
  descricao: string,
  insumos: readonly InsumoParaCorrespondencia[],
  apelidos: readonly ApelidoParaCorrespondencia[] = [],
  fornecedorId?: string | null,
): CorrespondenciaDeInsumo | null {
  const texto = normalizarTextoDeCorrespondencia(descricao)
  if (!texto || !insumos.length) return null

  const porId = new Map(insumos.map((insumo) => [insumo.id, insumo]))

  const candidatosApelido = apelidos.filter((apelido) => apelido.textoNormalizado === texto && porId.has(apelido.insumoId))
  if (candidatosApelido.length) {
    const escopo = fornecedorId ?? ""
    const preferido = candidatosApelido.find((a) => (a.escopoFornecedor ?? "") === escopo)
      ?? candidatosApelido.find((a) => !(a.escopoFornecedor ?? ""))
      ?? candidatosApelido[0]
    const insumo = porId.get(preferido.insumoId)!
    return { id: insumo.id, nome: insumo.nome, confianca: "ALTA", origem: "APELIDO" }
  }

  const palavras = tokensUteis(descricao)
  if (!palavras.length) return null

  let melhor: {
    id: string
    nome: string
    pontos: number
    tokensCadastro: number
    confianca: ConfiancaCorrespondencia
  } | null = null

  for (const insumo of insumos) {
    const doCadastro = tokensUteis(insumo.nome)
    if (!doCadastro.length) continue

    const nomeNormalizado = normalizarTextoDeCorrespondencia(insumo.nome)
    if (nomeNormalizado === texto) {
      return { id: insumo.id, nome: insumo.nome, confianca: "ALTA", origem: "NOME" }
    }

    const pontos = palavras.filter((palavra) => doCadastro.includes(palavra)).length
    if (pontos === 0) continue
    const confianca = confiancaPorSobreposicao(pontos, palavras.length, doCadastro.length)
    if (
      !melhor
      || pontos > melhor.pontos
      || (pontos === melhor.pontos && confiancaRank(confianca) > confiancaRank(melhor.confianca))
      || (pontos === melhor.pontos && confianca === melhor.confianca && insumo.nome.length < melhor.nome.length)
      || (pontos === melhor.pontos && confianca === melhor.confianca && insumo.nome.length === melhor.nome.length && insumo.id < melhor.id)
    ) {
      melhor = { id: insumo.id, nome: insumo.nome, pontos, tokensCadastro: doCadastro.length, confianca }
    }
  }

  return melhor
    ? { id: melhor.id, nome: melhor.nome, confianca: melhor.confianca, origem: "NOME" }
    : null
}

function confiancaRank(valor: ConfiancaCorrespondencia): number {
  if (valor === "ALTA") return 3
  if (valor === "MEDIA") return 2
  return 1
}
