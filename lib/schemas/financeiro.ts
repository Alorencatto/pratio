import { z } from "zod"

import { ehDataValida, somarDias, type ISODateString } from "@/lib/domain/datas"

const data = z.string().refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")
  .transform((valor) => valor as ISODateString)

export const esquemaPeriodoFinanceiro = z.object({ de: data, ate: data }).refine(
  ({ de, ate }) => ate >= de && ate <= somarDias(de, 365),
  { path: ["ate"], message: "Informe um período em ordem cronológica de até 366 dias." },
)

export type PeriodoFinanceiro = z.infer<typeof esquemaPeriodoFinanceiro>
