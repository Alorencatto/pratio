import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"
import { esquemaStatusPedido } from "@/lib/schemas/pedido"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

const data = z
  .string()
  .refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")
  .transform((valor) => valor as ISODateString)

/** Query string vazia do n8n/`$fromAI` → ausente (não falha a validação). */
const dataOpcional = z.preprocess(
  (valor) => (typeof valor === "string" && valor.trim() === "" ? undefined : valor),
  data.optional(),
)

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
  data: dataOpcional,
})

export const esquemaQueryPedidos = z.object({
  /** Um dia só (compatível com o protótipo). Preferir `de`/`ate` para períodos. */
  data: dataOpcional,
  de: dataOpcional,
  ate: dataOpcional,
  status: z.preprocess(
    (valor) => (typeof valor === "string" && valor.trim() === "" ? undefined : valor),
    z.string().optional(),
  ),
  cliente: z.preprocess(
    (valor) => (typeof valor === "string" && valor.trim() === "" ? undefined : valor),
    z.string().trim().max(80).optional(),
  ),
}).superRefine((valor, ctx) => {
  const de = valor.de ?? valor.data
  const ate = valor.ate ?? valor.data
  if (de && ate && de > ate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "A data inicial deve ser anterior ou igual à final.",
      path: ["ate"],
    })
  }
})

export const esquemaParametroNumeroPedido = z.object({
  numero: z.coerce.number().int().positive().max(1_000_000),
})

export const esquemaQueryEntregas = z.object({
  data: dataOpcional,
})

export const esquemaQueryProducao = z.object({
  inicio: data,
  fim: dataOpcional,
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
  fim: dataOpcional,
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

export const esquemaCotaAssistente = z.object({
  tipo: z.enum(["MENSAGEM", "FOTO_NOTA"]),
  mensagemId: z.string().trim().min(1).max(150),
})

export const esquemaQueryAcoesAssistentePainel = z.object({
  de: data.optional(),
  ate: data.optional(),
  userId: identificadorAuditoria.optional(),
  tipo: z.enum([
    "LISTA_MARCAR_COMPRADO",
    "PEDIDO_MUDAR_STATUS",
    "PEDIDO_REGISTRAR_PAGAMENTO",
    "COMPRA_REGISTRAR",
  ]).optional(),
  status: z.enum(["PENDENTE", "EXECUTADA", "CANCELADA", "DESFEITA", "FALHOU", "EXPIRADA"]).optional(),
  cursor: identificadorAuditoria.optional(),
  limite: z.coerce.number().int().min(1).max(100).default(LIMITE_PADRAO_LISTA),
}).refine((d) => !d.de || !d.ate || d.de <= d.ate, {
  message: "A data inicial deve ser anterior à final.",
  path: ["de"],
})

const esquemaPrepararLista = z.object({
  tipo: z.literal("LISTA_MARCAR_COMPRADO"),
  parametros: z.object({
    listaId: identificadorAuditoria.optional(),
    itens: z.array(z.object({ insumo: z.string().trim().min(1).max(150), comprado: z.boolean() })).min(1).max(100),
  }),
})

const esquemaPrepararStatus = z.object({
  tipo: z.literal("PEDIDO_MUDAR_STATUS"),
  parametros: z.object({
    numero: z.coerce.number().int().positive().max(1_000_000),
    status: esquemaStatusPedido.shape.para,
  }),
})

const esquemaPrepararPagamento = z.object({
  tipo: z.literal("PEDIDO_REGISTRAR_PAGAMENTO"),
  parametros: z.object({
    numero: z.coerce.number().int().positive().max(1_000_000),
    metodo: z.enum(["PIX", "DINHEIRO", "CARTAO", "TRANSFERENCIA", "OUTRO"]),
    valorReais: z.number().positive().max(1_000_000).transform((reais, ctx) => {
      const centavos = Math.round(reais * 100)
      if (centavos < 1) {
        ctx.addIssue({ code: "custom", message: "Informe um valor maior que zero." })
        return z.NEVER
      }
      return centavos
    }),
  }).transform(({ numero, metodo, valorReais }) => ({
    numero,
    metodo,
    valorCentavos: valorReais,
  })),
})

const esquemaPrepararCompra = z.object({
  tipo: z.literal("COMPRA_REGISTRAR"),
  parametros: z.object({
    rascunhoId: z.string().trim().min(1).max(64),
    itens: z.array(z.object({
      chave: z.string().trim().min(1).max(64),
      insumoId: z.string().trim().min(1).max(64).optional(),
    })).max(50).optional(),
    fornecedorId: z.string().trim().min(1).max(64).nullable().optional(),
    data: data.optional(),
  }),
})

export const esquemaItensLeituraCompra = z.object({
  estabelecimento: z.string().trim().min(1).max(160).nullable().optional(),
  data: data.nullable().optional(),
  itens: z.array(z.object({
    descricao: z.string().trim().min(1).max(160),
    quantidade: z.number().positive().nullable(),
    unidade: z.enum(["G", "KG", "ML", "L", "UN"]).nullable(),
    precoTotalCentavos: z.number().int().positive().max(100_000_000).nullable().optional(),
    precoTotal: z.number().positive().max(1_000_000).optional(),
    embalagemQuantidade: z.number().positive().nullable().optional(),
    embalagemUnidade: z.enum(["G", "KG", "ML", "L", "UN"]).nullable().optional(),
  }).transform((item) => {
    const precoTotalCentavos = item.precoTotalCentavos
      ?? (item.precoTotal !== undefined ? Math.round(item.precoTotal * 100) : null)
    return {
      descricao: item.descricao,
      quantidade: item.quantidade,
      unidade: item.unidade,
      precoTotalCentavos,
      embalagemQuantidade: item.embalagemQuantidade ?? null,
      embalagemUnidade: item.embalagemUnidade ?? null,
    }
  })).min(1).max(50),
})

/** `PEDIDO_ENTREGAR` permanece aceito: o fluxo publicado do n8n ainda envia esse tipo para concluir a entrega. */
export const esquemaPrepararAcao = z.preprocess((valor) => {
  if (!valor || typeof valor !== "object" || !("tipo" in valor) || valor.tipo !== "PEDIDO_ENTREGAR") return valor
  const parametros = "parametros" in valor && valor.parametros && typeof valor.parametros === "object" ? valor.parametros : {}
  return { tipo: "PEDIDO_MUDAR_STATUS", parametros: { ...parametros, status: "ENTREGUE" } }
}, z.discriminatedUnion("tipo", [
  esquemaPrepararLista,
  esquemaPrepararStatus,
  esquemaPrepararPagamento,
  esquemaPrepararCompra,
]))
