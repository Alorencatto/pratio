import { camposDoLote } from "./lote-estoque"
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
    precoTotalCentavos: z.number().int().min(0).max(100_000_000),
    ...camposDoLote,
    atualizaCusto: z.boolean(),
  })).min(1, "Inclua ao menos um insumo.").max(50),
}).refine((d) => new Set(d.itens.map((item) => item.insumoId)).size === d.itens.length, {
  path: ["itens"], message: "Informe quantidade e valor totais em uma única linha por insumo.",
})

export type DadosCompra = z.infer<typeof esquemaCompra> & { listaComprasId?: string }

const ateTresCasas = (valor: number) => Math.abs(Math.round(valor * 1000) - valor * 1000) < 1e-6

const itemExistenteDaNota = z.object({
  modo: z.literal("existente"),
  insumoId: z.string().min(1),
  unidadeBase: z.enum(["G", "ML", "UN"]),
  quantidade: z.string().regex(/^\d{1,9}(\.\d{1,3})?$/).refine((quantidade) => Number(quantidade) > 0),
  precoTotalCentavos: z.number().int().min(1).max(100_000_000),
  ...camposDoLote,
  atualizaCusto: z.boolean(),
  descricaoNota: z.string().trim().min(1).max(160).optional(),
})

const itemNovoDaNota = z.object({
  modo: z.literal("novo"),
  nome: z.string().trim().min(2).max(80),
  unidadeEntrada: z.enum(["G", "KG", "ML", "L", "UN"]),
  embalagemQuantidade: z
    .number()
    .positive()
    .max(999_999_999)
    .refine(ateTresCasas, "Use no máximo 3 casas decimais."),
  embalagemPrecoCentavos: z.number().int().min(1).max(100_000_000),
  quantidade: z.string().regex(/^\d{1,9}(\.\d{1,3})?$/).refine((quantidade) => Number(quantidade) > 0),
  precoTotalCentavos: z.number().int().min(1).max(100_000_000),
  ...camposDoLote,
  atualizaCusto: z.boolean(),
  descricaoNota: z.string().trim().min(1).max(160).optional(),
}).refine((d) => d.unidadeEntrada !== "UN" || Number.isInteger(d.embalagemQuantidade), {
  message: "Para unidades, use um número inteiro.",
  path: ["embalagemQuantidade"],
})

/** Confirmação da importação de nota (RF-806): vincula ou cria insumos e registra a compra. */
export const esquemaCompraPorNota = z.object({
  id: z.uuid(),
  data: z.string().refine(ehDataValida, "Informe uma data válida.").transform((data) => data as ISODateString),
  fornecedorId: z.string().min(1).nullable(),
  observacoes: z.string().trim().max(500),
  rascunhoId: z.string().min(1).optional(),
  itens: z.array(z.discriminatedUnion("modo", [itemExistenteDaNota, itemNovoDaNota]))
    .min(1, "Inclua ao menos um item.")
    .max(50),
}).superRefine((dados, ctx) => {
  const ids = dados.itens.flatMap((item) => (item.modo === "existente" ? [item.insumoId] : []))
  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({ code: "custom", path: ["itens"], message: "Junte quantidade e valor em uma única linha por insumo." })
  }
  const nomes = dados.itens.flatMap((item) => (item.modo === "novo" ? [item.nome.trim().toLocaleLowerCase("pt-BR")] : []))
  if (new Set(nomes).size !== nomes.length) {
    ctx.addIssue({ code: "custom", path: ["itens"], message: "Há mais de um item novo com o mesmo nome." })
  }
})

export type DadosCompraPorNota = z.infer<typeof esquemaCompraPorNota>

export const esquemaListaComprasRegistradas = z.object({
  cursor: z.uuid().optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
})

export const esquemaOrigemLista = z.object({
  id: z.uuid(),
  listaComprasId: z.string().min(1),
  data: esquemaCompra.shape.data,
  atualizaCusto: z.boolean().default(false),
  itensDaLista: z.array(z.string().min(1)).min(1).max(50),
}).refine((dados) => new Set(dados.itensDaLista).size === dados.itensDaLista.length, {
  path: ["itensDaLista"], message: "Selecione cada item uma única vez.",
})

export const esquemaRecebimento = z.object({
  itens: z.array(z.object({
    insumoId: z.string().min(1),
    quantidadeRecebida: z.string().regex(/^\d{1,9}(\.\d{1,3})?$/),
    precoRecebidoCentavos: z.number().int().min(0).max(100_000_000),
    motivoDivergencia: z.string().trim().max(250),
    ...camposDoLote,
  })).min(1).max(50),
}).refine((dados) => new Set(dados.itens.map((item) => item.insumoId)).size === dados.itens.length, {
  path: ["itens"], message: "Confira cada insumo uma única vez.",
})

export type DadosRecebimento = z.infer<typeof esquemaRecebimento>
