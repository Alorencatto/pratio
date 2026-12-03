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

export const esquemaFiltrosEquipe = z.object({
  busca: z.string().trim().max(80).optional(),
  papel: z.enum(["DONO", "GERENTE", "COZINHA", "ATENDENTE", "ENTREGADOR", "todos"]).default("todos"),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(100).default(50),
})

export type DadosCriarConvite = z.infer<typeof esquemaCriarConvite>
export type DadosAtualizarMembro = z.infer<typeof esquemaAtualizarMembro>
export type FiltrosDeEquipe = z.infer<typeof esquemaFiltrosEquipe>
