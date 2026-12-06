import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"

const dataDeCalendario = z
  .string({ error: "Informe a data da produção." })
  .refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")
  .transform((data) => data as ISODateString)

/** Corpo de PUT /api/v1/producao/marcacoes (RF-509). */
export const esquemaSalvarMarcacaoProducao = z.object({
  data: dataDeCalendario,
  produtoId: z.string().min(1, "Informe o produto."),
  quantidade: z.number({ error: "Informe a quantidade produzida." }),
  quantidadePlanejada: z.number().int().min(0),
  confirmarAcimaDoPlanejado: z.boolean().optional().default(false),
})

export type SalvarMarcacaoProducao = z.infer<typeof esquemaSalvarMarcacaoProducao>
