import { z } from "zod"

import { camposDoPeriodo, normalizarPeriodo, refinarPeriodo } from "@/lib/schemas/producao"

/**
 * POST /api/v1/listas-compras. Sem `novaVersao` (ou `false`), abre a versão mais recente do período e
 * dos critérios e só cria uma se não houver; com `novaVersao: true`, cria outra versão (D49).
 */
export const esquemaGerarListaCompras = z
  .object({ ...camposDoPeriodo, novaVersao: z.boolean({ error: "Informe true ou false em novaVersao." }).default(false) })
  .superRefine(refinarPeriodo)
  .transform((dados) => ({ ...normalizarPeriodo(dados), novaVersao: dados.novaVersao }))

/**
 * PUT /api/v1/listas-compras/[id]: só marca ou desmarca itens como comprados. Qualquer outro campo
 * (quantidade, embalagem, custo, período) é rejeitado, porque o snapshot nunca muda.
 */
export const esquemaMarcarComprados = z
  .object({
    itens: z
      .array(z.object({ id: z.string().min(1, "Informe o item."), comprado: z.boolean({ error: "Informe se o item foi comprado." }) }).strict())
      .min(1, "Informe ao menos um item.")
      .max(500, "Atualize no máximo 500 itens por vez."),
  })
  .strict()

/** GET texto/PDF: agrupamento da exportação. Sem o parâmetro, permanece por categoria. */
export const esquemaAgrupamentoExportacao = z.object({
  agrupar: z.enum(["categoria", "fornecedor"], { error: "Agrupe por categoria ou fornecedor." }).default("categoria"),
})

export type DadosGerarListaCompras = z.infer<typeof esquemaGerarListaCompras>
export type DadosMarcarComprados = z.infer<typeof esquemaMarcarComprados>
