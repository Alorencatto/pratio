import { z } from "zod"

const papeis = ["DONO", "GERENTE", "COZINHA", "ATENDENTE", "ENTREGADOR"] as const

export const esquemaCriarConvite = z.object({
  email: z.string({ error: "Informe o e-mail." }).trim().toLowerCase().pipe(z.email({ error: "Informe um e-mail válido." })),
  papel: z.enum(papeis, { error: "Escolha um papel válido." }),
})

export const esquemaAtualizarMembro = z.object({
  papel: z.enum(papeis).optional(),
  ativo: z.boolean().optional(),
}).refine((dados) => dados.papel !== undefined || dados.ativo !== undefined, { message: "Informe uma alteração." })

export type DadosCriarConvite = z.infer<typeof esquemaCriarConvite>
export type DadosAtualizarMembro = z.infer<typeof esquemaAtualizarMembro>
