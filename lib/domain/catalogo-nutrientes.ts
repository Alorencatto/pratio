export const CATALOGO_NUTRIENTES = [
  { chave: "calorias", nome: "Calorias", grupo: "Macronutrientes", ordem: 10, unidade: "KCAL", obrigatorioRotulo: true },
  { chave: "proteinas", nome: "Proteínas", grupo: "Macronutrientes", ordem: 20, unidade: "G", obrigatorioRotulo: true },
  { chave: "carboidratos", nome: "Carboidratos", grupo: "Macronutrientes", ordem: 30, unidade: "G", obrigatorioRotulo: true },
  { chave: "acucares_totais", nome: "Açúcares totais", grupo: "Macronutrientes", ordem: 32, unidade: "G", obrigatorioRotulo: true },
  { chave: "acucares_adicionados", nome: "Açúcares adicionados", grupo: "Macronutrientes", ordem: 34, unidade: "G", obrigatorioRotulo: true },
  { chave: "gorduras", nome: "Gorduras totais", grupo: "Macronutrientes", ordem: 40, unidade: "G", obrigatorioRotulo: true },
  { chave: "gorduras_saturadas", nome: "Gorduras saturadas", grupo: "Macronutrientes", ordem: 42, unidade: "G", obrigatorioRotulo: true },
  { chave: "gorduras_trans", nome: "Gorduras trans", grupo: "Macronutrientes", ordem: 44, unidade: "G", obrigatorioRotulo: true },
  { chave: "fibras", nome: "Fibras alimentares", grupo: "Macronutrientes", ordem: 50, unidade: "G", obrigatorioRotulo: true },
  { chave: "sodio", nome: "Sódio", grupo: "Minerais", ordem: 60, unidade: "MG", obrigatorioRotulo: true },
  { chave: "vitamina_a", nome: "Vitamina A", grupo: "Vitaminas", ordem: 100, unidade: "UG", obrigatorioRotulo: false },
  { chave: "vitamina_c", nome: "Vitamina C", grupo: "Vitaminas", ordem: 110, unidade: "MG", obrigatorioRotulo: false },
  { chave: "vitamina_d", nome: "Vitamina D", grupo: "Vitaminas", ordem: 120, unidade: "UG", obrigatorioRotulo: false },
  { chave: "vitamina_e", nome: "Vitamina E", grupo: "Vitaminas", ordem: 130, unidade: "MG", obrigatorioRotulo: false },
  { chave: "vitamina_b1", nome: "Vitamina B1", grupo: "Vitaminas", ordem: 140, unidade: "MG", obrigatorioRotulo: false },
  { chave: "vitamina_b2", nome: "Vitamina B2", grupo: "Vitaminas", ordem: 150, unidade: "MG", obrigatorioRotulo: false },
  { chave: "vitamina_b3", nome: "Vitamina B3", grupo: "Vitaminas", ordem: 160, unidade: "MG", obrigatorioRotulo: false },
  { chave: "vitamina_b6", nome: "Vitamina B6", grupo: "Vitaminas", ordem: 170, unidade: "MG", obrigatorioRotulo: false },
  { chave: "vitamina_b9", nome: "Vitamina B9", grupo: "Vitaminas", ordem: 180, unidade: "UG", obrigatorioRotulo: false },
  { chave: "vitamina_b12", nome: "Vitamina B12", grupo: "Vitaminas", ordem: 190, unidade: "UG", obrigatorioRotulo: false },
  { chave: "calcio", nome: "Cálcio", grupo: "Minerais", ordem: 200, unidade: "MG", obrigatorioRotulo: false },
  { chave: "ferro", nome: "Ferro", grupo: "Minerais", ordem: 210, unidade: "MG", obrigatorioRotulo: false },
  { chave: "magnesio", nome: "Magnésio", grupo: "Minerais", ordem: 220, unidade: "MG", obrigatorioRotulo: false },
  { chave: "zinco", nome: "Zinco", grupo: "Minerais", ordem: 230, unidade: "MG", obrigatorioRotulo: false },
  { chave: "potassio", nome: "Potássio", grupo: "Minerais", ordem: 240, unidade: "MG", obrigatorioRotulo: false },
] as const

export type ChaveDeNutriente = (typeof CATALOGO_NUTRIENTES)[number]["chave"]
export type UnidadeDeCatalogo = (typeof CATALOGO_NUTRIENTES)[number]["unidade"]

const POR_CHAVE = new Map(CATALOGO_NUTRIENTES.map((item) => [item.chave, item]))

export function metadadosDoNutriente(chave: string) {
  return POR_CHAVE.get(chave as ChaveDeNutriente) ?? null
}
