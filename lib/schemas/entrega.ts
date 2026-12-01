import { z } from "zod"

import { ehDataValida } from "@/lib/domain/datas"

export const esquemaFiltrosEntregas = z.object({
  data: z.string().refine(ehDataValida, "Informe uma data válida (AAAA-MM-DD).").optional(),
})

export const esquemaAtualizarEntrega = z
  .object({
    status: z.enum(["AGUARDANDO", "EM_ROTA", "ENTREGUE", "FALHOU"]).optional(),
    observacao: z
      .string()
      .trim()
      .max(300, "A observação pode ter no máximo 300 caracteres.")
      .nullable()
      .optional()
      .transform((v) => (v === undefined ? undefined : v && v.length > 0 ? v : null)),
  })
  .refine((d) => d.status !== undefined || d.observacao !== undefined, {
    message: "Informe ao menos um campo para atualizar a entrega.",
  })

export type FiltrosEntregas = z.infer<typeof esquemaFiltrosEntregas>
export type DadosAtualizarEntrega = z.infer<typeof esquemaAtualizarEntrega>
