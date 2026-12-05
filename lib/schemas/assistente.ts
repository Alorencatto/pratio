import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"

const data = z
  .string()
  .refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")
  .transform((valor) => valor as ISODateString)

export const esquemaConsumirCodigo = z.object({
  codigo: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Informe o código de 6 dígitos gerado no painel."),
})

export const esquemaToggleResumo = z.object({
  resumoDiarioAtivo: z.boolean(),
})

export const esquemaQueryHoje = z.object({
  data: data.optional(),
})

export const esquemaQueryPedidos = z.object({
  data: data.optional(),
  status: z.string().optional(),
  cliente: z.string().trim().max(80).optional(),
})

export const esquemaQueryEntregas = z.object({
  data: data.optional(),
})

export const esquemaQueryProducao = z.object({
  inicio: data,
  fim: data.optional(),
})

export const esquemaQueryEstoque = z.object({
  busca: z.string().trim().max(80).optional(),
  abaixoDoMinimo: z
    .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
    .optional()
    .transform((v) => v === true || v === "true" || v === "1"),
})

export const esquemaQueryMargens = z.object({
  inicio: data,
  fim: data.optional(),
  produto: z.string().trim().max(120).optional(),
})

export const esquemaQueryResumos = z.object({
  canal: z.string().trim().min(1),
})

export const esquemaQueryListaCompras = z.object({
  dias: z.string().regex(/^\d+$/, "Informe um horizonte de 1 a 31 dias.").transform(Number)
    .pipe(z.number().int().min(1).max(31)).optional(),
  ate: data.optional(),
  incluirPendentes: z.enum(["true", "false"]).optional().transform((valor) => valor === "true"),
}).refine((query) => query.dias === undefined || query.ate === undefined, "Informe dias ou uma data final.")

const identificadorAuditoria = z.string().trim().min(1).max(150)
const instanteAuditoria = z.iso.datetime().transform((valor) => new Date(valor))
const contadorAuditoria = z.number().int().min(0).max(2_147_483_647)

export const esquemaEventoAuditoriaAssistente = z.discriminatedUnion("tipo", [
  z.object({
    tipo: z.literal("ENTRADA"),
    mensagemId: identificadorAuditoria,
    texto: z.string().max(16_384).nullable(),
    ocorreuEm: instanteAuditoria,
  }),
  z.object({
    tipo: z.literal("SAIDA"),
    interacaoId: identificadorAuditoria,
    mensagemId: identificadorAuditoria,
    status: z.enum(["ENVIADA", "FALHOU"]),
    texto: z.string().max(16_384).nullable(),
    ocorreuEm: instanteAuditoria,
  }),
  z.object({
    tipo: z.literal("CHAMADA_MODELO"),
    interacaoId: identificadorAuditoria,
    execucaoId: identificadorAuditoria,
    chamadaId: identificadorAuditoria,
    provedor: identificadorAuditoria,
    modelo: identificadorAuditoria,
    tokensEntrada: contadorAuditoria.nullable(),
    tokensSaida: contadorAuditoria.nullable(),
    tokensTotal: contadorAuditoria.nullable(),
    latenciaMs: contadorAuditoria.nullable(),
    custo: z.object({
      origem: z.enum(["FATURADO", "ESTIMADO"]),
      moeda: z.string().regex(/^[A-Z]{3}$/),
      microunidades: z.string().regex(/^\d{1,18}$/).transform(BigInt),
    }).nullable(),
    ocorreuEm: instanteAuditoria,
  }),
])

export const esquemaQueryUsoAssistente = z.object({
  de: data.optional(),
  ate: data.optional(),
  userId: identificadorAuditoria.optional(),
  modelo: identificadorAuditoria.optional(),
})

export const esquemaQueryMensagensAssistente = z.object({
  userId: identificadorAuditoria.optional(),
  cursor: identificadorAuditoria.optional(),
})

export const esquemaPrepararAcao = z.object({
  tipo: z.literal("LISTA_MARCAR_COMPRADO"),
  parametros: z.object({
    listaId: identificadorAuditoria.optional(),
    itens: z.array(z.object({ insumo: z.string().trim().min(1).max(150), comprado: z.boolean() })).min(1).max(100),
  }),
})
