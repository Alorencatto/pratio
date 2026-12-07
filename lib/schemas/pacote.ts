import { z } from "zod"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

const metodo = z.enum(["PIX", "DINHEIRO", "CARTAO", "TRANSFERENCIA", "OUTRO"])

export const esquemaModeloPacote = z
  .object({
    nome: z.string().trim().min(2).max(80),
    quantidadeUnidades: z.number().int().min(1).max(10_000),
    precoCentavos: z.number().int().positive(),
    validadeDias: z.number().int().min(1).max(3650).nullable().optional(),
    produtoIds: z.array(z.string().min(1)).default([]),
    categoriaIds: z.array(z.string().min(1)).default([]),
    todosProdutos: z.boolean().default(false),
    todasCategorias: z.boolean().default(false),
    ativo: z.boolean().default(true),
  })
  .superRefine((d, ctx) => {
    const temProduto = d.todosProdutos || d.produtoIds.length > 0
    const temCategoria = d.todasCategorias || d.categoriaIds.length > 0
    if (!temProduto && !temCategoria) {
      ctx.addIssue({
        code: "custom",
        path: ["produtoIds"],
        message: "Informe produtos, categorias ou marque Todas.",
      })
    }
  })

export const esquemaFiltrosModelosPacote = z.object({
  busca: z.string().trim().max(80).optional(),
  ativos: z.enum(["true", "false", "todos"]).default("true"),
  cursor: z.string().optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
})

export const esquemaVenderPacote = z.object({
  modeloPacoteId: z.string().min(1),
  metodo: metodo,
  pagoEm: z.string().datetime().optional(),
})

export const esquemaAbatimentoItem = z.object({
  produtoId: z.string().min(1),
  pacoteClienteId: z.string().min(1),
  unidades: z.number().int().min(1).max(999),
})

export const esquemaFiltrosPacotesCliente = z.object({
  status: z.enum(["ATIVO", "ESGOTADO", "VENCIDO", "CANCELADO", "todos"]).default("todos"),
  cursor: z.string().optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
})

export type DadosModeloPacote = z.infer<typeof esquemaModeloPacote>
export type DadosVenderPacote = z.infer<typeof esquemaVenderPacote>
export type AbatimentoItemPedido = z.infer<typeof esquemaAbatimentoItem>
