import { z } from "zod"

import { unirAlimentos } from "@/lib/domain/filtro-alimento-mercado"
import { CodigoMercadoSalto } from "@/lib/generated/prisma/enums"

const alimentos = z.array(z.string().trim().min(1).max(100))
  .max(20, "Informe até 20 alimentos.")
  .transform((itens) => unirAlimentos(itens))

export const esquemaConfiguracaoPesquisaMercado = z.object({
  cep: z.string().trim().regex(/^\d{5}-?\d{3}$/, "Informe um CEP com 8 dígitos.")
    .transform((cep) => cep.replace("-", "")),
  mercados: z.array(z.enum(CodigoMercadoSalto)).min(1, "Selecione pelo menos um mercado.")
    .max(6).transform((mercados) => [...new Set(mercados)]),
  alimentos,
  usarIa: z.boolean(),
})

export const esquemaSubmissaoPesquisaMercado = z.object({
  alimentos: alimentos.default([]),
})

export type ConfiguracaoPesquisaMercadoData = z.output<typeof esquemaConfiguracaoPesquisaMercado>
