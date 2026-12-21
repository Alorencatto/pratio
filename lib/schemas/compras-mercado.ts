import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { z } from "zod"

export const esquemaFiltrosComparativo = z.object({
  busca: z.string().trim().max(100).optional(),
  marca: z.string().trim().max(100).optional(),
  listaId: z.string().min(1).optional(),
  economia: z.enum(["true", "false"]).default("false"),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
})

export const esquemaFiltrosLigacoes = z.object({
  busca: z.string().trim().max(100).optional(),
  listaId: z.string().min(1).optional(),
  status: z.enum(["PENDENTE", "CONFIRMADO", "NAO_VENDIDO", "todos"]).default("todos"),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
})

export const esquemaAtualizacaoMercado = z.object({
  alimento: z.string().trim().min(1).max(100).optional(),
  listaId: z.string().min(1).optional(),
})

export const esquemaLigacaoInsumoMercado = z.object({
  insumoId: z.string().min(1, "Informe o insumo."),
  fonteId: z.string().min(1, "Informe o mercado."),
  produtoId: z.string().min(1).nullable().optional(),
  status: z.enum(["PENDENTE", "CONFIRMADO", "NAO_VENDIDO"]),
})

export const esquemaHistoricoOferta = z.object({
  produtoId: z.string().min(1, "Informe o produto."),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
})

export const esquemaSugestoesProduto = z.object({
  insumoId: z.string().min(1),
  fonteId: z.string().min(1),
})

export type FiltrosComparativo = z.infer<typeof esquemaFiltrosComparativo>
export type FiltrosLigacoes = z.infer<typeof esquemaFiltrosLigacoes>
export type DadosLigacaoInsumoMercado = z.infer<typeof esquemaLigacaoInsumoMercado>
export type DadosAtualizacaoMercado = z.infer<typeof esquemaAtualizacaoMercado>
