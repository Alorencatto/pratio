import { z } from "zod"

import { ehDataValida, somarDias, type ISODateString } from "@/lib/domain/datas"
import { validarPeriodo } from "@/lib/domain/producao"

const STATUS_PEDIDO = [
  "PENDENTE",
  "CONFIRMADO",
  "EM_PRODUCAO",
  "PRONTO",
  "SAIU_PARA_ENTREGA",
  "ENTREGUE",
  "CANCELADO",
] as const

const data = z
  .string()
  .refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")
  .transform((valor) => valor as ISODateString)

const booleanoFlexivel = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === true || v === "true" || v === "1"))

const diasFlexivel = z
  .union([z.number().int(), z.string().regex(/^\d+$/, "Informe um horizonte de 1 a 31 dias.")])
  .optional()
  .transform((v) => (v === undefined ? undefined : typeof v === "number" ? v : Number(v)))
  .pipe(z.number().int().min(1).max(31).optional())

const cursor = z.string().trim().min(1).max(64).optional()

const statusPedidos = z
  .string()
  .optional()
  .superRefine((valor, ctx) => {
    if (!valor) return
    const partes = valor.split(",").map((p) => p.trim()).filter(Boolean)
    if (partes.length === 0) {
      ctx.addIssue({ code: "custom", message: "Informe ao menos um status válido." })
      return
    }
    for (const parte of partes) {
      if (!(STATUS_PEDIDO as readonly string[]).includes(parte)) {
        ctx.addIssue({
          code: "custom",
          message: `Status inválido: ${parte}. Use: ${STATUS_PEDIDO.join(", ")}.`,
        })
      }
    }
  })

export const esquemaMcpCriarToken = z.object({
  nome: z.string().trim().min(2, "Informe um nome entre 2 e 80 caracteres.").max(80),
})

export const esquemaMcpHoje = z.object({
  data: data.optional(),
})

export const esquemaMcpPedidos = z
  .object({
    data: data.optional(),
    de: data.optional(),
    ate: data.optional(),
    status: statusPedidos,
    cliente: z.string().trim().max(80).optional(),
    clienteId: z.string().trim().min(1).max(64).optional(),
    pagamento: z.enum(["PENDENTE", "PARCIAL", "PAGO", "ESTORNADO"]).optional(),
    cursor,
  })
  .refine((query) => !query.de || !query.ate || query.de <= query.ate, {
    path: ["ate"],
    message: "A data inicial deve ser anterior à final.",
  })

export const esquemaMcpPedidoDetalhe = z.object({
  numero: z.coerce.number().int().positive().max(1_000_000),
})

export const esquemaMcpEntregas = z.object({
  data: data.optional(),
})

export const esquemaMcpProducao = z
  .object({
    inicio: data,
    fim: data.optional(),
  })
  .superRefine((periodo, ctx) => {
    try {
      validarPeriodo({ de: periodo.inicio, ate: periodo.fim ?? periodo.inicio })
    } catch (erro) {
      ctx.addIssue({
        code: "custom",
        path: ["fim"],
        message: erro instanceof Error ? erro.message : "Período inválido.",
      })
    }
  })

export const esquemaMcpListaCompras = z
  .object({
    dias: diasFlexivel,
    ate: data.optional(),
    incluirPendentes: booleanoFlexivel,
  })
  .refine((query) => query.dias === undefined || query.ate === undefined, "Informe dias ou uma data final.")

export const esquemaMcpEstoque = z.object({
  busca: z.string().trim().max(80).optional(),
  abaixoDoMinimo: booleanoFlexivel,
  cursor,
})

export const esquemaMcpAlertas = z.object({})

export const esquemaMcpMargens = z
  .object({
    inicio: data,
    fim: data.optional(),
    produto: z.string().trim().max(120).optional(),
  })
  .refine(
    ({ inicio, fim }) => {
      const ate = fim ?? inicio
      return ate >= inicio && ate <= somarDias(inicio, 365)
    },
    { path: ["fim"], message: "Informe um período em ordem cronológica de até 366 dias." },
  )

const mes = z
  .string()
  .trim()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Informe o mês no formato AAAA-MM.")

const idempotencyKey = z.string().trim().min(1).max(128).optional()

export const esquemaMcpListaGerar = z
  .object({
    de: data.optional(),
    ate: data.optional(),
    dias: diasFlexivel,
    incluirPendentes: booleanoFlexivel,
    novaVersao: booleanoFlexivel,
    idempotencyKey,
  })
  .refine((query) => query.dias === undefined || query.ate === undefined, "Informe dias ou uma data final.")

const STATUS_DESTINO = [
  "PENDENTE",
  "CONFIRMADO",
  "EM_PRODUCAO",
  "PRONTO",
  "SAIU_PARA_ENTREGA",
  "ENTREGUE",
] as const

export const esquemaMcpAgenda = z
  .object({
    data: data.optional(),
    mes: mes.optional(),
  })
  .refine((query) => !(query.data && query.mes), "Informe data ou mes, nunca os dois.")

export const esquemaMcpPedidoMudarStatus = z.object({
  numero: z.coerce.number().int().positive().max(1_000_000),
  status: z.enum(STATUS_DESTINO),
  idempotencyKey,
})

export const esquemaMcpPedidoCancelar = z.object({
  numero: z.coerce.number().int().positive().max(1_000_000),
  motivo: z.string().trim().min(3, "Informe o motivo do cancelamento (mínimo 3 caracteres).").max(200),
  idempotencyKey,
})

export const esquemaMcpPedidoRegistrarPagamento = z
  .object({
    numero: z.coerce.number().int().positive().max(1_000_000),
    metodo: z.enum(["PIX", "DINHEIRO", "CARTAO", "TRANSFERENCIA", "OUTRO"]),
    valorReais: z.number().positive().max(1_000_000).optional(),
    valorCentavos: z.number().int().positive().max(100_000_000).optional(),
    idempotencyKey,
  })
  .superRefine((entrada, ctx) => {
    const temReais = entrada.valorReais !== undefined
    const temCentavos = entrada.valorCentavos !== undefined
    if (temReais === temCentavos) {
      ctx.addIssue({
        code: "custom",
        path: ["valorCentavos"],
        message: "Informe valorCentavos ou valorReais, nunca os dois.",
      })
    }
  })
  .transform((entrada) => ({
    numero: entrada.numero,
    metodo: entrada.metodo,
    valorCentavos: entrada.valorCentavos ?? Math.round((entrada.valorReais ?? 0) * 100),
    idempotencyKey: entrada.idempotencyKey,
  }))

export const esquemaMcpListaMarcarComprado = z.object({
  listaId: z.string().trim().min(1).max(64).optional(),
  itens: z
    .array(z.object({
      insumo: z.string().trim().min(1).max(150),
      comprado: z.boolean(),
    }))
    .min(1)
    .max(100),
  idempotencyKey,
})

export const esquemaMcpAcaoId = z.object({
  acaoId: z.string().trim().min(1).max(64),
})

export { esquemaItensLeituraCompra as esquemaMcpCompraLerItens } from "@/lib/schemas/assistente"

export const esquemaMcpCompraPreparar = z.object({
  rascunhoId: z.string().trim().min(1).max(64),
  itens: z
    .array(z.object({
      chave: z.string().trim().min(1).max(64),
      insumoId: z.string().trim().min(1).max(64).optional(),
    }))
    .max(50)
    .optional(),
  fornecedorId: z.string().trim().min(1).max(64).nullable().optional(),
  data: data.optional(),
  idempotencyKey,
})

export const esquemaMcpClientes = z.object({
  busca: z.string().trim().max(80).optional(),
  cursor,
})

export const esquemaMcpProdutos = z.object({
  busca: z.string().trim().max(80).optional(),
  cursor,
})

export {
  esquemaMcpAlergenicos,
  esquemaMcpClientePedidos,
  esquemaMcpCompra,
  esquemaMcpCompras,
  esquemaMcpEstoqueProdutos,
  esquemaMcpFornecedores,
  esquemaMcpLotes,
  esquemaMcpMensagemPedido,
  esquemaMcpMovimentacoesInsumo,
  esquemaMcpNutricao,
  esquemaMcpOrdemDoDia,
  esquemaMcpPacoteExtrato,
  esquemaMcpPacotesCliente,
  esquemaMcpPeriodoFinanceiro,
  esquemaMcpPeriodoProducao,
  esquemaMcpPixPedido,
  esquemaMcpReceita,
  esquemaMcpReceitas,
} from "@/lib/schemas/mcp-catalogo"

/** Objeto JSON livre devolvido em structuredContent. */
export const esquemaMcpSaida = z.record(z.string(), z.unknown())

const enderecoMcp = z.object({
  logradouro: z.string().trim().min(2),
  numero: z.string().trim().max(20).optional(),
  complemento: z.string().trim().max(80).optional(),
  bairro: z.string().trim().min(2),
  cidade: z.string().trim().min(2),
  uf: z.string().trim().length(2).transform((v) => v.toUpperCase()),
  cep: z.string().trim().max(9).optional(),
  referencia: z.string().trim().max(120).optional(),
})

const descontoMcp = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("VALOR"), centavos: z.number().int().min(0) }),
  z.object({ tipo: z.literal("PERCENTUAL"), percent: z.number().min(0).max(100) }),
])

export const esquemaMcpPedidoPreparar = z
  .object({
    clienteId: z.string().trim().min(1).max(64),
    itens: z
      .array(z.object({
        produtoId: z.string().trim().min(1).max(64),
        quantidade: z.coerce.number().int().min(1).max(999),
        observacao: z.string().trim().max(200).optional(),
      }))
      .min(1)
      .max(60),
    tipoEntrega: z.enum(["RETIRADA", "ENTREGA"]),
    dataEntrega: data,
    taxaEntregaCentavos: z.coerce.number().int().min(0),
    enderecoEntrega: enderecoMcp.nullable().optional(),
    janelaInicio: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    janelaFim: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    desconto: descontoMcp.optional(),
    descontoMotivo: z.string().trim().min(3).max(200).optional(),
    observacoes: z.string().trim().max(500).optional(),
    confirmarAoCriar: z.boolean().optional(),
    idempotencyKey,
  })
  .superRefine((d, ctx) => {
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
  })
