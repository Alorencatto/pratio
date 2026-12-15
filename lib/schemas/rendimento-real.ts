import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"

const quantidade = z.number().positive("Informe uma quantidade maior que zero.").max(999_999_999)

export const esquemaRegistrarRendimento = z.object({
  receitaId: z.string().min(1),
  data: z.string().refine(ehDataValida, "Informe uma data válida.").transform((d) => d as ISODateString),
  qtdeEsperada: quantidade,
  qtdeReal: quantidade,
  ordemProducaoId: z.string().min(1).optional(),
})

export type DadosRegistrarRendimento = z.infer<typeof esquemaRegistrarRendimento>
