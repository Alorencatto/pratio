import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"

const STATUS_PEDIDO = [
  "PENDENTE",
  "CONFIRMADO",
  "EM_PRODUCAO",
  "PRONTO",
  "SAIU_PARA_ENTREGA",
  "ENTREGUE",
  "CANCELADO",
] as const

const data = z
  .string()
  .refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")
  .transform((valor) => valor as ISODateString)

const booleanoFlexivel = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === true || v === "true" || v === "1"))

const diasFlexivel = z
  .union([z.number().int(), z.string().regex(/^\d+$/, "Informe um horizonte de 1 a 31 dias.")])
  .optional()
  .transform((v) => (v === undefined ? undefined : typeof v === "number" ? v : Number(v)))
  .pipe(z.number().int().min(1).max(31).optional())

const statusPedidos = z
  .string()
  .optional()
  .superRefine((valor, ctx) => {
    if (!valor) return
    const partes = valor.split(",").map((p) => p.trim()).filter(Boolean)
    if (partes.length === 0) {
      ctx.addIssue({ code: "custom", message: "Informe ao menos um status válido." })
      return
    }
    for (const parte of partes) {
      if (!(STATUS_PEDIDO as readonly string[]).includes(parte)) {
        ctx.addIssue({
          code: "custom",
          message: `Status inválido: ${parte}. Use: ${STATUS_PEDIDO.join(", ")}.`,
        })
      }
    }
  })

export const esquemaMcpCriarToken = z.object({
  nome: z.string().trim().min(2, "Informe um nome entre 2 e 80 caracteres.").max(80),
})

export const esquemaMcpHoje = z.object({
  data: data.optional(),
})

export const esquemaMcpPedidos = z.object({
  data: data.optional(),
  status: statusPedidos,
  cliente: z.string().trim().max(80).optional(),
})

export const esquemaMcpPedidoDetalhe = z.object({
  numero: z.coerce.number().int().positive().max(1_000_000),
})

export const esquemaMcpEntregas = z.object({
  data: data.optional(),
})

export const esquemaMcpProducao = z.object({
  inicio: data,
  fim: data.optional(),
})

export const esquemaMcpListaCompras = z
  .object({
    dias: diasFlexivel,
    ate: data.optional(),
    incluirPendentes: booleanoFlexivel,
  })
  .refine((query) => query.dias === undefined || query.ate === undefined, "Informe dias ou uma data final.")

export const esquemaMcpEstoque = z.object({
  busca: z.string().trim().max(80).optional(),
  abaixoDoMinimo: booleanoFlexivel,
})

export const esquemaMcpAlertas = z.object({})

export const esquemaMcpMargens = z.object({
  inicio: data,
  fim: data.optional(),
  produto: z.string().trim().max(120).optional(),
})
