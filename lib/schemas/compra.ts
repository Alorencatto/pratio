import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { z } from "zod"
import { ehDataValida, type ISODateString } from "@/lib/domain/datas"

export const esquemaCompra = z.object({
  id: z.uuid(),
  data: z.string().refine(ehDataValida, "Informe uma data válida.").transform((data) => data as ISODateString),
  fornecedorId: z.string().min(1).nullable(),
  observacoes: z.string().trim().max(500),
  itens: z.array(z.object({
    insumoId: z.string().min(1),
    unidadeBase: z.enum(["G", "ML", "UN"]),
    quantidade: z.string().regex(/^\d{1,9}(\.\d{1,3})?$/).refine((quantidade) => Number(quantidade) > 0),
    precoTotalCentavos: z.number().int().min(1).max(100_000_000),
    atualizaCusto: z.boolean(),
  })).min(1, "Inclua ao menos um insumo.").max(50),
}).refine((d) => new Set(d.itens.map((item) => item.insumoId)).size === d.itens.length, {
  path: ["itens"], message: "Informe quantidade e valor totais em uma única linha por insumo.",
})

export type DadosCompra = z.infer<typeof esquemaCompra>

export const esquemaListaComprasRegistradas = z.object({
  cursor: z.uuid().optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
})
