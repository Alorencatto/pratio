import { z } from "zod"

import { UNIDADES_DE_ENTRADA } from "@/lib/domain/conversao-unidades"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

const TIPOS_DE_INSUMO = ["INGREDIENTE", "EMBALAGEM", "OUTRO"] as const

/** Quantidade com no máximo 3 casas (o banco guarda Decimal(12,3)). Compara em milésimos para evitar ruído de ponto flutuante. */
const ateTresCasas = (valor: number) => Math.abs(Math.round(valor * 1000) - valor * 1000) < 1e-6

/** Cadastro e edição de insumo (RF-101, RF-102, RF-103). Os valores vêm como número (centavos no preço). */
export const esquemaInsumo = z
  .object({
    nome: z
      .string({ error: "Informe o nome do insumo." })
      .trim()
      .min(2, "Informe o nome do insumo.")
      .max(80, "O nome pode ter no máximo 80 caracteres."),
    tipo: z.enum(TIPOS_DE_INSUMO, { error: "Escolha o tipo do insumo." }),
    categoriaId: z.string().min(1).nullable(),
    unidadeEntrada: z.enum(UNIDADES_DE_ENTRADA, { error: "Escolha a unidade da embalagem." }),
    embalagemQuantidade: z
      .number({ error: "Informe a quantidade da embalagem." })
      .positive("A quantidade da embalagem precisa ser maior que zero.")
      .max(999_999_999, "Quantidade alta demais.")
      .refine(ateTresCasas, "Use no máximo 3 casas decimais."),
    embalagemPrecoCentavos: z
      .number({ error: "Informe o preço da embalagem." })
      .int("Informe o preço em centavos.")
      .min(1, "Informe o preço da embalagem.")
      .max(100_000_000, "O preço da embalagem pode ser de no máximo R$ 1.000.000,00."),
    fatorCorrecao: z
      .number({ error: "Informe o fator de correção." })
      .min(1, "O fator de correção não pode ser menor que 1. Use 1 quando não houver perda.")
      .max(10, "O fator de correção pode ser de no máximo 10.")
      .refine(ateTresCasas, "Use no máximo 3 casas decimais."),
    fatorCoccao: z
      .number({ error: "Informe o fator de cocção." })
      .min(0.01, "O fator de cocção precisa ser maior que zero.")
      .max(5, "O fator de cocção pode ser de no máximo 5.")
      .refine(ateTresCasas, "Use no máximo 3 casas decimais."),
    ativo: z.boolean(),
    exigeValidade: z.boolean().optional(),
  })
  .refine((d) => d.unidadeEntrada !== "UN" || Number.isInteger(d.embalagemQuantidade), {
    message: "Para unidades, use um número inteiro.",
    path: ["embalagemQuantidade"],
  })

/** Lote de preços (RF-110): um ou mais insumos, cada um com o novo preço da embalagem em centavos. */
export const esquemaPrecosEmLote = z
  .object({
    itens: z
      .array(
        z.object({
          id: z.string().min(1),
          embalagemPrecoCentavos: z.number().int().min(1, "Informe o preço da embalagem.").max(100_000_000),
        }),
      )
      .min(1, "Altere ao menos um preço.")
      .max(200, "Salve até 200 preços por vez."),
  })
  .refine((d) => new Set(d.itens.map((i) => i.id)).size === d.itens.length, {
    message: "O mesmo insumo aparece mais de uma vez.",
    path: ["itens"],
  })

/** Categoria de insumo (RF-104). */
export const esquemaCategoriaDeInsumo = z.object({
  nome: z
    .string({ error: "Informe o nome da categoria." })
    .trim()
    .min(2, "Informe o nome da categoria.")
    .max(60, "O nome da categoria pode ter no máximo 60 caracteres."),
})

/** Filtros da listagem (vêm da query string, então tudo chega como texto). */
export const esquemaFiltrosInsumos = z.object({
  busca: z.string().trim().max(80).optional(),
  categoriaId: z.string().min(1).optional(),
  tipo: z.enum(TIPOS_DE_INSUMO).optional(),
  ativo: z.enum(["true", "false", "todos"]).default("true"),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(200).default(LIMITE_PADRAO_LISTA),
})

export type DadosInsumo = z.infer<typeof esquemaInsumo>
export type DadosPrecosEmLote = z.infer<typeof esquemaPrecosEmLote>
export type FiltrosInsumos = z.infer<typeof esquemaFiltrosInsumos>
