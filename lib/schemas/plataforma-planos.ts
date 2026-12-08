import { z } from "zod"

import { Modulo } from "@/lib/generated/prisma/enums"

const limiteOpcional = z.union([z.number().int().min(0).max(10_000_000), z.null()])

export const esquemaCodigoDePlano = z.enum(["gratis", "essencial", "pro"])

export const esquemaAtualizacaoDePlano = z.object({
  nome: z.string().trim().min(2).max(80).optional(),
  precoMensalCentavos: z.number().int().min(0).max(10_000_000).optional(),
  limitePedidosMes: limiteOpcional.optional(),
  limiteProdutos: limiteOpcional.optional(),
  limiteMembros: limiteOpcional.optional(),
  limiteCreditosAssistenteMes: limiteOpcional.optional(),
  modulosIncluidos: z.array(z.nativeEnum(Modulo)).optional(),
  ativo: z.boolean().optional(),
}).refine((dados) => Object.keys(dados).length > 0, {
  message: "Informe ao menos um campo para atualizar.",
})
