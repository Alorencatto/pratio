import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"

const quantidade = z.string().regex(/^\d{1,9}(\.\d{1,3})?$/, "Informe uma quantidade com até três casas decimais.")

export const esquemaItemContagemInicial = z.object({
  insumoId: z.string().min(1),
  saldo: quantidade,
  minimo: quantidade.optional(),
  validade: z
    .string()
    .refine(ehDataValida, "Informe uma validade válida.")
    .transform((data) => data as ISODateString)
    .optional(),
})

export const esquemaContagemInicial = z.object({
  itens: z.array(esquemaItemContagemInicial).min(1, "Informe ao menos um insumo.").max(200),
})

export type DadosContagemInicial = z.infer<typeof esquemaContagemInicial>
