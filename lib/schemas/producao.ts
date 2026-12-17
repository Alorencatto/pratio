import { camposDoLote } from "./lote-estoque"
import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"
import { PERIODO_MAXIMO_ORDENS_EM_LOTE, validarPeriodoParaOrdensEmLote } from "@/lib/domain/ordens-producao-lote"
import { validarPeriodo } from "@/lib/domain/producao"

const dataDeCalendario = (mensagem: string) =>
  z.string({ error: mensagem }).refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")

/** Na query string chega "true"/"false"; no corpo JSON, booleano. Padrão: não incluir pendentes. */
const incluirPendentes = z
  .union([z.boolean(), z.stringbool({ error: "Use true ou false para incluir pedidos pendentes." })])
  .default(false)

/** Campos do período de produção e de lista de compras (RF-502 a RF-504). */
export const camposDoPeriodo = {
  de: dataDeCalendario("Informe a data inicial."),
  ate: dataDeCalendario("Informe a data final.").optional(),
  incluirPendentes,
}

interface DadosDoPeriodo {
  de: string
  ate?: string | undefined
  incluirPendentes: boolean
}

/** Período válido: datas reais, `de` <= `ate` e no máximo 31 dias. */
export function refinarPeriodo(dados: DadosDoPeriodo, ctx: z.RefinementCtx): void {
  if (!ehDataValida(dados.de) || (dados.ate !== undefined && !ehDataValida(dados.ate))) return
  try {
    validarPeriodo({ de: dados.de as ISODateString, ate: (dados.ate ?? dados.de) as ISODateString })
  } catch (erro) {
    ctx.addIssue({ code: "custom", path: ["ate"], message: erro instanceof Error ? erro.message : "Período inválido." })
  }
}

export function normalizarPeriodo(dados: DadosDoPeriodo) {
  return { de: dados.de as ISODateString, ate: (dados.ate ?? dados.de) as ISODateString, incluirPendentes: dados.incluirPendentes }
}

/** `de` obrigatório, `ate` opcional (padrão: o mesmo dia), no máximo 31 dias, `incluirPendentes` explícito. */
export const esquemaPeriodoDeProducao = z.object(camposDoPeriodo).superRefine(refinarPeriodo).transform(normalizarPeriodo)

export type PeriodoDaRequisicao = z.infer<typeof esquemaPeriodoDeProducao>

export const esquemaNovaOrdem = z.object({
  data: dataDeCalendario("Informe a data da produção.").transform((data) => data as ISODateString),
  incluirPendentes,
})

/** Corpo de POST /api/v1/producao/ordens/lote (RF-510): período ≤ 7 dias. */
export const esquemaOrdensDoPeriodo = z
  .object(camposDoPeriodo)
  .superRefine((dados, ctx) => {
    if (!ehDataValida(dados.de) || (dados.ate !== undefined && !ehDataValida(dados.ate))) return
    const de = dados.de
    const ate = dados.ate ?? dados.de
    try {
      validarPeriodoParaOrdensEmLote({ de, ate })
    } catch (erro) {
      ctx.addIssue({
        code: "custom",
        path: ["ate"],
        message: erro instanceof Error ? erro.message : `Período inválido (máximo ${PERIODO_MAXIMO_ORDENS_EM_LOTE} dias).`,
      })
    }
  })
  .transform(normalizarPeriodo)

export const esquemaAtualizarOrdem = z.object({
  concluir: z.boolean().default(false),
  /** F3 (#196): permite concluir mesmo sem saldo suficiente, registrando a diferença como AJUSTE. */
  registrarDivergencia: z.boolean().default(false),
  /** Entrada rápida aplicada junto da conclusão, na mesma transação da baixa. */
  entradasRapidas: z.array(z.object({
    insumoId: z.string().min(1),
    quantidade: z.string().regex(/^\d{1,9}(\.\d{1,3})?$/, "Informe uma quantidade com até três casas decimais."),
    ...camposDoLote,
  })).max(100).optional()
    .refine((entradas) => !entradas || new Set(entradas.map(({ insumoId }) => insumoId)).size === entradas.length,
      "Cada insumo deve aparecer uma única vez.")
    .refine((entradas) => !entradas || entradas.every(({ quantidade }) => Number(quantidade) > 0),
      "Informe uma quantidade maior que zero."),
  itens: z.array(z.object({
    id: z.string().min(1),
    quantidade: z.number().int().min(0).max(2147483647),
    ...camposDoLote,
  })).min(1),
}).refine(({ itens }) => new Set(itens.map(({ id }) => id)).size === itens.length, "Cada item deve aparecer uma única vez.")
