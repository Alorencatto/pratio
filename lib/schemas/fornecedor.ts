import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { z } from "zod"

export const esquemaFornecedor = z.object({
  nome: z.string().trim().min(2, "Informe o nome do fornecedor.").max(100, "O nome pode ter no máximo 100 caracteres."),
  telefone: z.string().trim().max(30, "O telefone pode ter no máximo 30 caracteres."),
  observacoes: z.string().trim().max(500, "As observações podem ter no máximo 500 caracteres."),
  ativo: z.boolean(),
})

export const esquemaFiltrosFornecedores = z.object({
  busca: z.string().trim().max(100).optional(),
  ativo: z.enum(["true", "false", "todos"]).default("true"),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(200).default(LIMITE_PADRAO_LISTA),
})

export type DadosFornecedor = z.infer<typeof esquemaFornecedor>
export type FiltrosFornecedores = z.infer<typeof esquemaFiltrosFornecedores>
