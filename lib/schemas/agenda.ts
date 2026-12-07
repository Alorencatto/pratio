import { z } from "zod"

import { ehDataValida } from "@/lib/domain/datas"

const data = z.string().refine(ehDataValida, "Informe uma data válida.")

export const esquemaMesDaAgenda = z.object({
  mes: z.string().regex(/^\d{4}-\d{2}$/, "Informe o mês no formato AAAA-MM."),
  categoriaId: z.string().min(1).optional(),
  produtoId: z.string().min(1).optional(),
})

export const esquemaDiaDaAgenda = z.object({
  data,
})

export const esquemaConferirAgenda = z.object({
  data,
  pedidoId: z.string().min(1).optional(),
  itens: z.array(z.object({
    produtoId: z.string().min(1),
    quantidade: z.number().int().min(1).max(999),
  })).max(60).default([]),
})

export const esquemaFuncionamento = z.object({
  diasFuncionamento: z.array(z.number().int().min(0).max(6)).min(1, "Marque pelo menos um dia de funcionamento.").max(7),
  capacidadePedidosDia: z.number().int().positive().max(9999).nullable(),
  capacidadeUnidadesDia: z.number().int().positive().max(99999).nullable(),
}).superRefine((dados, ctx) => {
  if (new Set(dados.diasFuncionamento).size !== dados.diasFuncionamento.length) {
    ctx.addIssue({ code: "custom", path: ["diasFuncionamento"], message: "Não repita o mesmo dia da semana." })
  }
})

export const esquemaBloqueioAgenda = z.object({
  inicio: data,
  fim: data,
  motivo: z.string().trim().min(3, "Informe o motivo do bloqueio.").max(120),
}).refine((dados) => dados.fim >= dados.inicio, { message: "A data final deve ser igual ou posterior à inicial.", path: ["fim"] })

export type DadosFuncionamento = z.infer<typeof esquemaFuncionamento>
export type DadosBloqueioAgenda = z.infer<typeof esquemaBloqueioAgenda>
export type DadosConferirAgenda = z.infer<typeof esquemaConferirAgenda>
