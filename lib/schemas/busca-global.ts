import { z } from "zod"

import { TAMANHO_MAXIMO_TERMO_BUSCA } from "@/lib/domain/busca-global"

export const esquemaBuscaGlobal = z.object({
  q: z.string().trim().max(TAMANHO_MAXIMO_TERMO_BUSCA).optional().default(""),
})

export type ConsultaBuscaGlobal = z.infer<typeof esquemaBuscaGlobal>
