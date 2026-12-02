import { z } from "zod"

import { ehDataValida } from "@/lib/domain/datas"

export const esquemaConviteDoPiloto = z.object({
  nomeNegocio: z.string().trim().min(2, "Informe o nome do negócio.").max(80),
  email: z.string().trim().toLowerCase().pipe(z.email({ error: "Informe um e-mail válido." })),
})

export const esquemaOperacaoDoPiloto = z.discriminatedUnion("acao", [
  z.object({ acao: z.literal("status"), status: z.enum(["ATIVO", "SUSPENSO", "CANCELADO"]) }),
  z.object({
    acao: z.literal("pagamento"),
    valorCentavos: z.number().int().positive().max(2147483647),
    data: z.string().refine(ehDataValida, "Informe uma data válida."),
    referencia: z.string().trim().min(1, "Informe a referência do Pix.").max(120),
  }),
])
