import { z } from "zod"

export const esquemaTrocaDePlano = z.object({
  codigo: z.literal("essencial"),
})
