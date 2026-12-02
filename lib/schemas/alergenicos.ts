import { z } from "zod"

import { CHAVES_ALERGENICOS } from "@/lib/domain/alergenicos"

const registro = z.object({
  chave: z.enum(CHAVES_ALERGENICOS),
  estado: z.enum(["CONTEM", "PODE_CONTER", "DESCONHECIDO", "NAO_CONTEM"]),
  observacao: z.string().trim().max(500).optional(),
}).strict()

export const esquemaAlergenicosInsumo = z.object({ alergenicos: z.array(registro) }).strict()
export const esquemaRevisaoAlergenicosProduto = z.object({
  ingredientes: z.array(z.string().trim().min(1).max(120)).min(1).max(200),
  alergenicos: z.array(registro),
}).strict()

export type DadosAlergenicosInsumo = z.infer<typeof esquemaAlergenicosInsumo>
export type DadosRevisaoAlergenicosProduto = z.infer<typeof esquemaRevisaoAlergenicosProduto>
