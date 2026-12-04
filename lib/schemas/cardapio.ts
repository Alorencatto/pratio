import { z } from "zod"
import { ehDataValida } from "@/lib/domain/datas"

const item = z.object({
  produtoId: z.string().min(1),
  data: z.string().refine(ehDataValida, "Informe uma data válida.").nullable().optional(),
  precoCentavos: z.number().int().min(0).nullable().optional(),
  limiteQuantidade: z.number().int().positive().nullable().optional(),
})

const campos = {
  titulo: z.string().trim().min(2, "Informe o nome do cardápio.").max(100),
  tipo: z.enum(["DIA", "SEMANA", "ENCOMENDA"]),
  dataInicio: z.string().refine(ehDataValida, "Informe uma data válida."),
  dataFim: z.string().refine(ehDataValida, "Informe uma data válida."),
  corteEm: z.string().datetime({ offset: true }).nullable().optional(),
  sinalPercentual: z.number().int().min(0).max(100).nullable().optional(),
  mensagemTopo: z.string().trim().max(500).nullable().optional(),
  itens: z.array(item).max(200).default([]),
}

export const esquemaSalvarCardapio = z.object(campos).superRefine((dados, contexto) => {
  if (dados.dataFim < dados.dataInicio) contexto.addIssue({ code: "custom", path: ["dataFim"], message: "A data final deve ser igual ou posterior à inicial." })
  if (dados.tipo === "DIA" && dados.dataInicio !== dados.dataFim) contexto.addIssue({ code: "custom", path: ["dataFim"], message: "Cardápios do tipo Dia usam uma única data." })
  if (dados.itens.some((linha) => linha.data && (linha.data < dados.dataInicio || linha.data > dados.dataFim))) contexto.addIssue({ code: "custom", path: ["itens"], message: "A data de um item deve estar dentro do período do cardápio." })
  const chaves = dados.itens.map((linha) => `${linha.produtoId}:${linha.data ?? "*"}`)
  if (new Set(chaves).size !== chaves.length) contexto.addIssue({ code: "custom", path: ["itens"], message: "O mesmo produto não pode aparecer duas vezes na mesma data." })
  for (const produtoId of new Set(dados.itens.map((linha) => linha.produtoId))) {
    const linhas = dados.itens.filter((linha) => linha.produtoId === produtoId)
    if (linhas.some((linha) => linha.data === null || linha.data === undefined) && linhas.length > 1) contexto.addIssue({ code: "custom", path: ["itens"], message: "Um produto válido para todo o período não pode repetir em datas específicas." })
  }
})

export const esquemaFiltrosCardapios = z.object({
  busca: z.string().trim().max(80).optional(),
  publicado: z.enum(["true", "false", "todos"]).default("todos"),
  cursor: z.string().min(1).optional(),
  limite: z.coerce.number().int().min(1).max(200).default(50),
})

export type DadosSalvarCardapio = z.infer<typeof esquemaSalvarCardapio>
export type FiltrosDeCardapios = z.infer<typeof esquemaFiltrosCardapios>
