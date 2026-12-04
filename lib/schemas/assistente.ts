import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"

const data = z
  .string()
  .refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")
  .transform((valor) => valor as ISODateString)

export const esquemaConsumirCodigo = z.object({
  codigo: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Informe o código de 6 dígitos gerado no painel."),
})

export const esquemaToggleResumo = z.object({
  resumoDiarioAtivo: z.boolean(),
})

export const esquemaQueryHoje = z.object({
  data: data.optional(),
})

export const esquemaQueryPedidos = z.object({
  data: data.optional(),
  status: z.string().optional(),
  cliente: z.string().trim().max(80).optional(),
})

export const esquemaQueryEntregas = z.object({
  data: data.optional(),
})

export const esquemaQueryProducao = z.object({
  inicio: data,
  fim: data.optional(),
})

export const esquemaQueryEstoque = z.object({
  busca: z.string().trim().max(80).optional(),
  abaixoDoMinimo: z
    .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
    .optional()
    .transform((v) => v === true || v === "true" || v === "1"),
})

export const esquemaQueryMargens = z.object({
  inicio: data,
  fim: data.optional(),
  produto: z.string().trim().max(120).optional(),
})

export const esquemaQueryResumos = z.object({
  canal: z.string().trim().min(1),
})
