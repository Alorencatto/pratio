import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"
import { ehPrimeiroDiaDoMes } from "@/lib/domain/fechamento"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

export const CATEGORIAS_CUSTO_INDIRETO = [
  "ENERGIA",
  "AGUA",
  "GAS",
  "ALUGUEL",
  "INTERNET",
  "TELEFONE",
  "MANUTENCAO",
  "MAO_DE_OBRA_INDIRETA",
  "OUTRO",
] as const

export const esquemaCustoIndireto = z.object({
  nome: z.string().trim().min(2, "Informe o nome do custo.").max(100, "O nome pode ter no máximo 100 caracteres."),
  categoria: z.enum(CATEGORIAS_CUSTO_INDIRETO),
  valorMensalCentavos: z.number().int().min(0).max(100_000_000),
  vigenteDesde: z
    .string()
    .refine(ehDataValida, "Informe o mês no formato AAAA-MM-DD.")
    .refine((valor) => ehPrimeiroDiaDoMes(valor as ISODateString), "A vigência deve começar no primeiro dia do mês.")
    .transform((valor) => valor as ISODateString),
  ativo: z.boolean().default(true),
})

export const esquemaAtualizarCustoIndireto = z.object({
  nome: z.string().trim().min(2).max(100),
  categoria: z.enum(CATEGORIAS_CUSTO_INDIRETO),
  ativo: z.boolean(),
  valorMensalCentavos: z.number().int().min(0).max(100_000_000).optional(),
  vigenteDesde: z
    .string()
    .refine(ehDataValida, "Informe o mês no formato AAAA-MM-DD.")
    .refine((valor) => ehPrimeiroDiaDoMes(valor as ISODateString), "A vigência deve começar no primeiro dia do mês.")
    .transform((valor) => valor as ISODateString)
    .optional(),
}).superRefine((dados, ctx) => {
  if ((dados.valorMensalCentavos !== undefined) !== (dados.vigenteDesde !== undefined)) {
    ctx.addIssue({
      code: "custom",
      path: ["valorMensalCentavos"],
      message: "Informe o valor e o mês de vigência juntos.",
    })
  }
})

export const esquemaFiltrosCustosIndiretos = z.object({
  q: z.string().trim().max(100).optional(),
  categoria: z.enum(CATEGORIAS_CUSTO_INDIRETO).optional(),
  ativo: z.enum(["true", "false", "todos"]).default("true"),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(200).default(LIMITE_PADRAO_LISTA),
})

export type DadosCustoIndireto = z.infer<typeof esquemaCustoIndireto>
export type DadosAtualizarCustoIndireto = z.infer<typeof esquemaAtualizarCustoIndireto>
export type FiltrosCustosIndiretos = z.infer<typeof esquemaFiltrosCustosIndiretos>
