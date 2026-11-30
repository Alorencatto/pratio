import { z } from "zod"
const UNIDADES = ["G", "KG", "ML", "L", "UN"] as const
const item = z.object({ insumoId: z.string().min(1).nullable().optional(), receitaId: z.string().min(1).nullable().optional(), quantidade: z.number().positive().max(999_999_999), unidade: z.enum(UNIDADES), ordem: z.number().int().min(0) }).refine((i) => Boolean(i.insumoId) !== Boolean(i.receitaId), "Escolha exatamente um insumo ou uma receita.")
const itens = z.array(item).min(1).max(40)
export const esquemaProduto = z.object({ nome: z.string().trim().min(2).max(80), descricao: z.string().max(500).optional(), tipo: z.enum(["MARMITA", "DOCE", "SALGADO", "BEBIDA", "KIT", "OUTRO"]), categoriaId: z.string().min(1).nullable(), rotuloUnidadeVenda: z.string().trim().max(30).default("un"), tempoPreparoMin: z.number().int().min(0).nullable().optional(), validadeDias: z.number().int().min(0).nullable().optional(), margemAlvoPercent: z.number().min(0).max(99.99).optional(), precoVendaCentavos: z.number().int().min(1).max(10_000_000).optional(), ativo: z.boolean().default(true), itens })
export const esquemaFiltrosProdutos = z.object({ busca: z.string().trim().max(80).optional(), ativo: z.enum(["true", "false", "todos"]).default("true"), cursor: z.string().optional(), limite: z.coerce.number().int().min(1).max(200).default(50) })
export const esquemaSimulacao = z.object({ itens, tempoPreparoMin: z.number().int().min(0).nullable().optional(), margemAlvoPercent: z.number().min(0).max(99.99).optional(), taxaPagamentoPercent: z.number().min(0).max(99.99).optional(), precoVendaCentavos: z.number().int().min(0).max(10_000_000).optional() })
export type DadosProduto = z.infer<typeof esquemaProduto>
export type FiltrosProdutos = z.infer<typeof esquemaFiltrosProdutos>
export type DadosSimulacao = z.infer<typeof esquemaSimulacao>
