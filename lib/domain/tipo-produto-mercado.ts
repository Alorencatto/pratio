import { normalizarNomeDaNota } from "@/lib/domain/correspondencia-de-insumo"

export type TipoProdutoMercado =
  | "FARINHA_GENERICA"
  | "FARINHA_TRIGO"
  | "FARINHA_LACTEA"
  | "FARINHA_EMPANAR"
  | "FARINHA_OUTRO"
  | "MELHORADOR_FARINHA"
  | "MIX_FARINHA"
  | "BISCOITO"
  | "MASSA_ALIMENTICIA"
  | "PAO"
  | "BOLO"
  | "LEITE_LIQUIDO"
  | "LEITE_EM_PO"
  | "LEITE_CONDENSADO"
  | "CREME_DE_LEITE"
  | "BEBIDA_LACTEA"
  | "LEITE_VEGETAL"
  | "IOGURTE"
  | "QUEIJO"
  | "MANTEIGA"
  | "MARGARINA"
  | "OLEO_SOJA"
  | "OLEO_CANOLA"
  | "OLEO_MILHO"
  | "OLEO_GIRASSOL"
  | "OLEO_GENERICO"
  | "AZEITE"
  | "ACUCAR"
  | "ADOCANTE"
  | "ARROZ"
  | "ARROZ_INTEGRAL"
  | "FEIJAO"
  | "CAFE"
  | "CAFE_CAPSULA"
  | "CHA"
  | "REFRIGERANTE"
  | "ENERGETICO"
  | "AGUA"
  | "SUCO"
  | "BEBIDA_ALCOOLICA"
  | "MOLHO_TOMATE"
  | "EXTRATO_TOMATE"
  | "MOLHO"
  | "AVEIA"
  | "CEREAL"
  | "AMIDO"
  | "FERMENTO"
  | "SAL"
  | "CHOCOLATE"
  | "ACHOCOLATADO"
  | "OVOS"
  | "DOCE"
  | "OUTRO"

const TERMOS_NAO_ALIMENTO = [
  "CREME DENTAL",
  "DETERGENTE",
  "SABAO",
  "SHAMPOO",
  "CONDICIONADOR",
  "FRALDA",
  "ABSORVENTE",
  "PILHA",
  "ESCOVA",
  "PANO",
  "SACO",
  "TOALHA",
  "PAPEL HIGIENICO",
  "PAPEL TOALHA",
  "FILTRO",
  "VELA",
  "ESCORREDOR",
  "PANELA",
  "FRIGIDEIRA",
  "ASSADEIRA",
  "TALHER",
  "ESPATULA",
  "TESOURA",
  "GARRAFA",
  "COADOR",
  "ALUMINIO",
  "DESODORANTE",
  "FILME",
  "FIO DENTAL",
  "GUARDANAPO",
  "CARGA",
  "FERTILIZANTE",
  "RACAO",
  "PERFUME",
  "HIGIENE",
  "LIMPEZA",
  "LAVA LOUCAS",
  "ROUPA",
] as const

const TERMOS_FARINHA_OUTRO = [
  "ARROZ",
  "MILHO",
  "MANDIOCA",
  "AVEIA",
  "AMENDOA",
  "AMENDOAS",
  "CASTANHA",
  "COCO",
  "BANANA",
  "BERINJELA",
  "CHIA",
  "LINHACA",
  "OSSO",
  "MIX",
  "MULTIUSO",
] as const

function contem(texto: string, termo: string): boolean {
  return texto.includes(termo)
}

function contemAlgum(texto: string, termos: readonly string[]): boolean {
  return termos.some((termo) => contem(texto, termo))
}

function contemPalavra(texto: string, termo: string): boolean {
  return new RegExp(`(?:^| )${termo}(?: |$)`).test(texto)
}

/**
 * Classifica o tipo comercial do produto/insumo para impedir correspondências
 * entre alimentos parecidos, mas incompatíveis (farinha de trigo ≠ farinha láctea ≠ biscoito).
 */
export function classificarTipoProdutoMercado(texto: string): TipoProdutoMercado | null {
  const normalizado = normalizarNomeDaNota(texto)
  if (!normalizado) return null

  if (contemAlgum(normalizado, TERMOS_NAO_ALIMENTO)) return "OUTRO"
  if (contem(normalizado, "TRIGO PARA KIBE") || contem(normalizado, "TRIGO KIBE") || contem(normalizado, "TRIGO PARA QUIBE")) {
    return "OUTRO"
  }
  if (contemPalavra(normalizado, "MELHORADOR")) return "MELHORADOR_FARINHA"
  if (contem(normalizado, "MIX DE FARINHA") || contem(normalizado, "MIX FARINHA")) return "MIX_FARINHA"
  if (contem(normalizado, "BISCOITO") || contem(normalizado, "BOLACHA")) return "BISCOITO"
  if (contem(normalizado, "FARINHA DE TRIGO") || contem(normalizado, "FARINHA TRIGO")) return "FARINHA_TRIGO"
  if (contem(normalizado, "FARINHA LACTEA")) return "FARINHA_LACTEA"
  if (
    contem(normalizado, "FARINHA DE ROSCA")
    || contem(normalizado, "FARINHA ROSCA")
    || contem(normalizado, "PANKO")
    || contem(normalizado, "FARINHA PARA EMPANAR")
    || contem(normalizado, "FARINHA ORIENTAL")
  ) {
    return "FARINHA_EMPANAR"
  }
  if (contem(normalizado, "FARINHA")) {
    return contemAlgum(normalizado, TERMOS_FARINHA_OUTRO) ? "FARINHA_OUTRO" : "FARINHA_GENERICA"
  }
  if (contem(normalizado, "AVEIA")) return "AVEIA"
  if (
    contem(normalizado, "CEREAL")
    || contem(normalizado, "GRANOLA")
    || contem(normalizado, "CORNFLAKES")
    || contem(normalizado, "CORN FLAKES")
  ) {
    return "CEREAL"
  }
  if (contemPalavra(normalizado, "FIBRA")) return "OUTRO"
  if (contem(normalizado, "MACARRAO") || contem(normalizado, "ESPAGUETE") || contem(normalizado, "LASANHA")) {
    return "MASSA_ALIMENTICIA"
  }
  if (contem(normalizado, "PAO")) return "PAO"
  if (contem(normalizado, "BOLO")) return "BOLO"
  if (contem(normalizado, "LEITE DE COCO") || contem(normalizado, "LEITE VEGETAL") || contem(normalizado, "BEBIDA VEGETAL")) {
    return "LEITE_VEGETAL"
  }
  if (contem(normalizado, "IOGURTE") || contem(normalizado, "LEITE FERMENTADO")) return "IOGURTE"
  if (contem(normalizado, "BEBIDA LACTEA")) return "BEBIDA_LACTEA"
  if (contem(normalizado, "LEITE CONDENSADO")) return "LEITE_CONDENSADO"
  if (contem(normalizado, "CREME DE LEITE")) return "CREME_DE_LEITE"
  if (contem(normalizado, "LEITE EM PO") || contem(normalizado, "COMPOSTO LACTEO")) return "LEITE_EM_PO"
  if (contem(normalizado, "QUEIJO") || contem(normalizado, "REQUEIJAO")) return "QUEIJO"
  if (contem(normalizado, "MARGARINA")) return "MARGARINA"
  if (contem(normalizado, "COUVE MANTEIGA")) return "OUTRO"
  if (contemPalavra(normalizado, "MANTEIGA")) return "MANTEIGA"
  if (contem(normalizado, "AZEITE")) return "AZEITE"
  if (contemPalavra(normalizado, "OLEO")) {
    if (contem(normalizado, "SOJA")) return "OLEO_SOJA"
    if (contem(normalizado, "CANOLA")) return "OLEO_CANOLA"
    if (contem(normalizado, "MILHO")) return "OLEO_MILHO"
    if (contem(normalizado, "GIRASSOL")) return "OLEO_GIRASSOL"
    return "OLEO_GENERICO"
  }
  if (contem(normalizado, "ARROZ INTEGRAL")) return "ARROZ_INTEGRAL"
  if (contemPalavra(normalizado, "ARROZ")) return "ARROZ"
  if (contem(normalizado, "FEIJAO")) return "FEIJAO"
  if (contem(normalizado, "CAPSULA") && contem(normalizado, "CAFE")) return "CAFE_CAPSULA"
  if (contem(normalizado, "CAFE")) return "CAFE"
  if (contemPalavra(normalizado, "CHA")) return "CHA"
  if (
    contem(normalizado, "REFRIGERANTE")
    || contemPalavra(normalizado, "GUARANA")
    || contemPalavra(normalizado, "COCA")
    || contemPalavra(normalizado, "FANTA")
    || contem(normalizado, "AGUA TONICA")
  ) {
    return "REFRIGERANTE"
  }
  if (contem(normalizado, "ENERGETICO")) return "ENERGETICO"
  if (contem(normalizado, "CERVEJA") || contem(normalizado, "VINHO") || contem(normalizado, "BEBIDA ALCOOLICA")) {
    return "BEBIDA_ALCOOLICA"
  }
  if (contem(normalizado, "SUCO") || contem(normalizado, "NECTAR")) return "SUCO"
  if (contem(normalizado, "AGUA SANITARIA") || contem(normalizado, "AGUA OXIGENADA")) return "OUTRO"
  if (contemPalavra(normalizado, "AGUA")) return "AGUA"
  if (contem(normalizado, "MOLHO DE TOMATE") || (contem(normalizado, "MOLHO") && contem(normalizado, "TOMATE"))) {
    return "MOLHO_TOMATE"
  }
  if (contem(normalizado, "EXTRATO DE TOMATE")) return "EXTRATO_TOMATE"
  if (contem(normalizado, "MOLHO")) return "MOLHO"
  if (contem(normalizado, "ADOCANTE")) return "ADOCANTE"
  if (contemPalavra(normalizado, "ACUCAR")) return "ACUCAR"
  if (contem(normalizado, "AMIDO") || contemPalavra(normalizado, "MAIZENA")) return "AMIDO"
  if (contem(normalizado, "FERMENTO")) return "FERMENTO"
  if (contemPalavra(normalizado, "SAL")) return "SAL"
  if (contem(normalizado, "ACHOCOLATADO")) return "ACHOCOLATADO"
  if (contem(normalizado, "CHOCOLATE")) return "CHOCOLATE"
  if (contem(normalizado, "OVOS") || contemPalavra(normalizado, "OVO")) return "OVOS"
  if (contem(normalizado, "DOCE")) return "DOCE"
  if (contemPalavra(normalizado, "LEITE")) return "LEITE_LIQUIDO"
  if (contem(normalizado, "TOMATE")) return "OUTRO"
  return null
}

const OLEOS_GENERICOS = ["OLEO_SOJA", "OLEO_CANOLA", "OLEO_MILHO", "OLEO_GIRASSOL", "OLEO_GENERICO"] as const

const COMPATIVEIS: Partial<Record<TipoProdutoMercado, readonly TipoProdutoMercado[]>> = {
  FARINHA_GENERICA: ["FARINHA_GENERICA", "FARINHA_TRIGO", "FARINHA_LACTEA", "FARINHA_OUTRO"],
  OLEO_GENERICO: OLEOS_GENERICOS,
  MOLHO: ["MOLHO", "MOLHO_TOMATE"],
  ARROZ: ["ARROZ", "ARROZ_INTEGRAL"],
}

/** Diz se os tipos podem representar o mesmo alimento; tipo desconhecido não bloqueia. */
export function tiposDeProdutoCompativeis(
  tipoA: TipoProdutoMercado | null,
  tipoB: TipoProdutoMercado | null,
): boolean {
  if (!tipoA || !tipoB) return true
  if (tipoA === tipoB) return true
  if (tipoA === "OUTRO" || tipoB === "OUTRO") return false
  return COMPATIVEIS[tipoA]?.includes(tipoB) ?? false
}

/** Nomes de tipos incompatíveis entram apenas como aviso de revisão, nunca como confiança alta. */
export function descreverTipoProduto(tipo: TipoProdutoMercado | null): string | null {
  if (!tipo) return null
  return tipo.replaceAll("_", " ").toLowerCase()
}
