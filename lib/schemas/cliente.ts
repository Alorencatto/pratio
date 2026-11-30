import { z } from "zod"
import { normalizarTelefoneBR } from "@/lib/domain/telefone"

export const esquemaCliente = z.object({
  nome: z.string().trim().min(2, "Informe o nome do cliente.").max(80, "O nome pode ter no máximo 80 caracteres."),
  telefone: z.string().trim().min(1, "Informe um telefone com DDD.").transform((t, ctx) => {
    const telefone = normalizarTelefoneBR(t)
    if (!telefone) { ctx.addIssue({ code: "custom", message: "Informe um telefone com DDD." }); return z.NEVER }
    return telefone
  }),
})
export const esquemaFiltrosClientes = z.object({ busca: z.string().trim().max(80).optional(), cursor: z.string().min(1).optional(), limite: z.coerce.number().int().min(1).max(200).default(50) })
export type DadosCliente = z.infer<typeof esquemaCliente>
