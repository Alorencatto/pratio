import { z } from "zod"
import { ehDataValida, type ISODateString } from "@/lib/domain/datas"

export const camposDoLote = {
  validade: z.string().refine(ehDataValida, "Informe uma validade válida.").transform((data) => data as ISODateString).optional(),
  codigoLote: z.string().trim().min(1).max(80).optional(),
}
