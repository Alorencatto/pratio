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

export const esquemaCheckoutPublico = z.object({
  cardapioId: z.string().min(1),
  nome: z.string().trim().min(2, "Informe seu nome.").max(80),
  telefone: z.string().trim().min(1, "Informe um telefone com DDD.").transform((valor, contexto) => {
    const digitos = valor.replace(/\D/g, "").replace(/^0(?=\d{10,11}$)/, "").replace(/^55(?=\d{10,11}$)/, "")
    const valido = (digitos.length === 10 || digitos.length === 11) && Number(digitos.slice(0, 2)) >= 11 && (digitos.length !== 11 || digitos[2] === "9")
    if (!valido) { contexto.addIssue({ code: "custom", message: "Informe um telefone válido com DDD." }); return z.NEVER }
    return `+55${digitos}`
  }),
  dataEntrega: z.string().refine(ehDataValida, "Informe uma data válida."),
  tipoEntrega: z.enum(["RETIRADA", "ENTREGA"]),
  enderecoEntrega: z.object({
    logradouro: z.string().trim().min(2), numero: z.string().trim().max(20).optional(), complemento: z.string().trim().max(80).optional(),
    bairro: z.string().trim().min(2), cidade: z.string().trim().min(2), uf: z.string().trim().length(2).transform((v) => v.toUpperCase()),
    cep: z.string().trim().max(9).optional(), referencia: z.string().trim().max(120).optional(),
  }).nullable().optional(),
  itens: z.array(z.object({ cardapioItemId: z.string().min(1), quantidade: z.number().int().min(1).max(999) })).min(1).max(60),
  observacoes: z.string().trim().max(500).optional(),
  consentimentoLgpd: z.literal(true, { error: "É necessário aceitar o uso dos dados para registrar o pedido." }),
  aceitaMarketing: z.boolean().default(false),
}).superRefine((dados, contexto) => {
  if (dados.tipoEntrega === "ENTREGA" && !dados.enderecoEntrega) contexto.addIssue({ code: "custom", path: ["enderecoEntrega"], message: "Informe o endereço de entrega." })
  if (dados.tipoEntrega === "RETIRADA" && dados.enderecoEntrega) contexto.addIssue({ code: "custom", path: ["enderecoEntrega"], message: "Retirada não exige endereço." })
  if (new Set(dados.itens.map((linha) => linha.cardapioItemId)).size !== dados.itens.length) contexto.addIssue({ code: "custom", path: ["itens"], message: "Remova itens duplicados do carrinho." })
})

export type DadosSalvarCardapio = z.infer<typeof esquemaSalvarCardapio>
export type FiltrosDeCardapios = z.infer<typeof esquemaFiltrosCardapios>
export type DadosCheckoutPublico = z.infer<typeof esquemaCheckoutPublico>
