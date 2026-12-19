import { z } from "zod"

import { ehDataValida } from "@/lib/domain/datas"

const quantidade = z.number().positive().max(999_999_999).refine(
  (n) => Math.abs(Math.round(n * 1000) - n * 1000) < 1e-6,
  "Use no máximo 3 casas decimais.",
)

export const esquemaConsultaRendimentoDoDia = z.object({
  data: z.string().refine(ehDataValida, "Informe a data no formato AAAA-MM-DD."),
})

export const esquemaRegistrarRendimentos = z.object({
  data: z.string().refine(ehDataValida, "Informe a data no formato AAAA-MM-DD."),
  ordemProducaoId: z.string().min(1).optional(),
  producao: z.array(z.object({
    produtoId: z.string().min(1),
    quantidade: z.number().int().min(0),
  })).min(1),
  itens: z.array(z.object({
    receitaId: z.string().min(1),
    qtdeReal: quantidade,
  })).min(1, "Informe quanto cada receita rendeu."),
})

export const esquemaAplicarRendimento = z.object({
  confirmar: z.literal(true, { error: "Confirme a atualização da ficha." }),
})

export type DadosRegistrarRendimentos = z.infer<typeof esquemaRegistrarRendimentos>
