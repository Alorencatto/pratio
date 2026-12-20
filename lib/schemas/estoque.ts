import { camposDoLote } from "./lote-estoque"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { z } from "zod"
import { TIPOS_MANUAIS_ESTOQUE } from "@/lib/domain/estoque-insumo"
import { MOTIVOS_PADRAO_PERDA } from "@/lib/domain/perda-estoque"

const quantidade = z.string().regex(/^\d{1,9}(\.\d{1,3})?$/, "Informe uma quantidade com até três casas decimais.")

export const esquemaMotivoPadraoPerda = z.enum(MOTIVOS_PADRAO_PERDA)

export const esquemaMovimentacaoManual = z.object({
  insumoId: z.string().min(1),
  tipo: z.enum(TIPOS_MANUAIS_ESTOQUE),
  quantidade,
  ...camposDoLote,
  loteId: z.string().min(1).optional(),
  motivo: z.string().trim().min(1, "Informe o motivo da movimentação.").max(300),
  motivoPadrao: esquemaMotivoPadraoPerda.optional(),
}).refine((d) => !d.loteId || d.tipo === "PERDA", { path: ["loteId"], message: "Selecione um lote apenas para registrar perda." }).refine((d) => d.tipo === "AJUSTE" || Number(d.quantidade) > 0, { path: ["quantidade"], message: "Informe uma quantidade maior que zero." }).refine((d) => d.tipo !== "PERDA" || d.motivoPadrao !== undefined, { path: ["motivoPadrao"], message: "Escolha o motivo da perda." })

export const esquemaMinimoEstoque = z.object({ insumoId: z.string().min(1), minimo: quantidade })
export const esquemaListaEstoque = z.object({
  busca: z.string().trim().max(80).optional(),
  situacao: z.enum(["todos", "abaixo"]).default("todos"),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
})
export type FiltrosListaEstoque = z.infer<typeof esquemaListaEstoque>
export const esquemaHistoricoEstoque = z.object({
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
  insumoId: z.string().min(1),
  cursor: z.string().min(1).optional(),
})

const unidades = z.string().regex(/^\d{1,9}$/, "Informe uma quantidade inteira em unidades.")
export const esquemaMovimentacaoProduto = z.object({
  produtoId: z.string().min(1),
  tipo: z.enum(TIPOS_MANUAIS_ESTOQUE),
  quantidade: unidades,
  ...camposDoLote,
  loteId: z.string().min(1).optional(),
  motivo: z.string().trim().min(1, "Informe o motivo da movimentação.").max(300),
  motivoPadrao: esquemaMotivoPadraoPerda.optional(),
}).refine((d) => !d.loteId || d.tipo === "PERDA", { path: ["loteId"], message: "Selecione um lote apenas para registrar perda." }).refine((d) => d.tipo === "AJUSTE" || Number(d.quantidade) > 0, { path: ["quantidade"], message: "Informe uma quantidade maior que zero." }).refine((d) => d.tipo !== "PERDA" || d.motivoPadrao !== undefined, { path: ["motivoPadrao"], message: "Escolha o motivo da perda." })
export const esquemaMinimoProduto = z.object({ produtoId: z.string().min(1), minimo: unidades })
export const esquemaHistoricoProduto = esquemaHistoricoEstoque.omit({ insumoId: true }).extend({ produtoId: z.string().min(1) })
