import { z } from "zod"

import { ehDataValida, type ISODateString } from "@/lib/domain/datas"
import { esquemaStatusPedido } from "@/lib/schemas/pedido"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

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

export const esquemaParametroNumeroPedido = z.object({
  numero: z.coerce.number().int().positive().max(1_000_000),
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
    "PEDIDO_CRIAR",
    "PEDIDO_CANCELAR",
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

const esquemaPrepararListaGerar = z.object({
  tipo: z.literal("LISTA_GERAR"),
  parametros: z.object({
    de: data.optional(),
    ate: data.optional(),
    dias: z.coerce.number().int().min(1).max(31).optional(),
    incluirPendentes: z.boolean().default(false),
    novaVersao: z.boolean().default(false),
  }),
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

const enderecoPedidoAssistente = z.object({
  logradouro: z.string().trim().min(2),
  numero: z.string().trim().max(20).optional(),
  complemento: z.string().trim().max(80).optional(),
  bairro: z.string().trim().min(2),
  cidade: z.string().trim().min(2),
  uf: z.string().trim().length(2).transform((v) => v.toUpperCase()),
  cep: z.string().trim().max(9).optional(),
  referencia: z.string().trim().max(120).optional(),
})

const descontoPedidoAssistente = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("VALOR"), centavos: z.number().int().min(0) }),
  z.object({ tipo: z.literal("PERCENTUAL"), percent: z.number().min(0).max(100) }),
])

const esquemaPrepararCancelarPedido = z.object({
  tipo: z.literal("PEDIDO_CANCELAR"),
  parametros: z.object({
    numero: z.coerce.number().int().positive().max(1_000_000),
    motivo: z.string().trim().min(3, "Informe o motivo do cancelamento (mínimo 3 caracteres).").max(200),
  }),
})

const esquemaPrepararCriarPedido = z.object({
  tipo: z.literal("PEDIDO_CRIAR"),
  parametros: z.object({
    clienteId: z.string().trim().min(1).max(64),
    itens: z.array(z.object({
      produtoId: z.string().trim().min(1).max(64),
      quantidade: z.number().int().min(1).max(999),
      observacao: z.string().trim().max(200).optional(),
    })).min(1).max(60),
    tipoEntrega: z.enum(["RETIRADA", "ENTREGA"]),
    dataEntrega: data,
    taxaEntregaCentavos: z.number().int().min(0),
    enderecoEntrega: enderecoPedidoAssistente.nullable().optional(),
    janelaInicio: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    janelaFim: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    desconto: descontoPedidoAssistente.optional(),
    descontoMotivo: z.string().trim().min(3).max(200).optional(),
    observacoes: z.string().trim().max(500).optional(),
    confirmarAoCriar: z.boolean().default(false),
  }).superRefine((d, ctx) => {
    if (d.tipoEntrega === "ENTREGA" && !d.enderecoEntrega) {
      ctx.addIssue({ code: "custom", path: ["enderecoEntrega"], message: "Informe o endereço de entrega." })
    }
    if (d.tipoEntrega === "RETIRADA" && d.taxaEntregaCentavos !== 0) {
      ctx.addIssue({ code: "custom", path: ["taxaEntregaCentavos"], message: "A retirada não tem taxa de entrega." })
    }
    if (d.janelaInicio && d.janelaFim && d.janelaInicio >= d.janelaFim) {
      ctx.addIssue({ code: "custom", path: ["janelaFim"], message: "O fim da janela deve ser depois do início." })
    }
    if (d.desconto && (!d.descontoMotivo || d.descontoMotivo.length < 3)) {
      ctx.addIssue({ code: "custom", path: ["descontoMotivo"], message: "Informe o motivo do desconto (mínimo 3 caracteres)." })
    }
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

/** POST /api/assistente/v1/compras/nfce — proxy da URL do QR SEFAZ-SP (n8n → Pratio). */
export const esquemaConsultaNfceSp = z.object({
  url: z.string().trim().url().max(2000),
})

/** `PEDIDO_ENTREGAR` permanece aceito: o fluxo publicado do n8n ainda envia esse tipo para concluir a entrega. */
export const esquemaPrepararAcao = z.preprocess((valor) => {
  if (!valor || typeof valor !== "object" || !("tipo" in valor) || valor.tipo !== "PEDIDO_ENTREGAR") return valor
  const parametros = "parametros" in valor && valor.parametros && typeof valor.parametros === "object" ? valor.parametros : {}
  return { tipo: "PEDIDO_MUDAR_STATUS", parametros: { ...parametros, status: "ENTREGUE" } }
}, z.discriminatedUnion("tipo", [
  esquemaPrepararLista,
  esquemaPrepararListaGerar,
  esquemaPrepararStatus,
  esquemaPrepararPagamento,
  esquemaPrepararCompra,
  esquemaPrepararCriarPedido,
  esquemaPrepararCancelarPedido,
]))
