import type { CATEGORIAS_CUSTO_INDIRETO } from "@/lib/schemas/custo-indireto"

export const ROTULO_CATEGORIA_CUSTO: Record<(typeof CATEGORIAS_CUSTO_INDIRETO)[number], string> = {
  ENERGIA: "Energia",
  AGUA: "Água",
  GAS: "Gás",
  ALUGUEL: "Aluguel",
  INTERNET: "Internet",
  TELEFONE: "Telefone",
  MANUTENCAO: "Manutenção",
  MAO_DE_OBRA_INDIRETA: "Mão de obra indireta",
  OUTRO: "Outro",
}

export const OPCOES_CATEGORIA_CUSTO = (Object.entries(ROTULO_CATEGORIA_CUSTO) as [keyof typeof ROTULO_CATEGORIA_CUSTO, string][])
  .map(([value, label]) => ({ value, label }))
