import { z } from "zod"

import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

const UNIDADES = ["G", "KG", "ML", "L", "UN"] as const
const quantidade = z.number().positive().max(999_999_999).refine((n) => Math.abs(Math.round(n * 1000) - n * 1000) < 1e-6, "Use no máximo 3 casas decimais.")
const item = z.object({ insumoId: z.string().min(1).nullable().optional(), subReceitaId: z.string().min(1).nullable().optional(), quantidade, unidade: z.enum(UNIDADES), quantidadeEhBruta: z.boolean().default(true), ordem: z.number().int().min(0) }).refine((i) => Boolean(i.insumoId) !== Boolean(i.subReceitaId), "Escolha exatamente um insumo ou uma sub-receita.")
export const esquemaReceita = z.object({ nome: z.string().trim().min(2).max(80), descricao: z.string().max(500).optional(), modoPreparo: z.string().max(5000).optional(), rendimentoQtde: quantidade, rendimentoUnidade: z.enum(UNIDADES), perdaPercent: z.number().min(0).max(99.99), tempoPreparoMin: z.number().int().min(0).nullable().optional(), validadeDias: z.number().int().min(0).nullable().optional(), ativo: z.boolean().default(true), itens: z.array(item).min(1).max(60) })
export const esquemaFiltrosReceitas = z.object({ busca: z.string().trim().max(80).optional(), ativo: z.enum(["true", "false", "todos"]).default("true"), cursor: z.string().min(1).optional(), limite: z.coerce.number().int().min(1).max(200).default(LIMITE_PADRAO_LISTA) })
export type DadosReceita = z.infer<typeof esquemaReceita>
export type FiltrosReceitas = z.infer<typeof esquemaFiltrosReceitas>
