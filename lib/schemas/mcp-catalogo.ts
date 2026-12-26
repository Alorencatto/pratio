import { z } from "zod"

import { ehDataValida, somarDias, type ISODateString } from "@/lib/domain/datas"
import { validarPeriodo } from "@/lib/domain/producao"

const data = z
  .string()
  .refine(ehDataValida, "Informe uma data válida no formato AAAA-MM-DD.")
  .transform((valor) => valor as ISODateString)

const booleanoFlexivel = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === true || v === "true" || v === "1"))

const cursor = z.string().trim().min(1).max(64).optional()
const id = z.string().trim().min(1).max(64)

export const esquemaMcpPeriodoFinanceiro = z
  .object({
    de: data,
    ate: data,
  })
  .refine(
    ({ de, ate }) => ate >= de && ate <= somarDias(de, 365),
    { path: ["ate"], message: "Informe um período em ordem cronológica de até 366 dias." },
  )

export const esquemaMcpClientePedidos = z.object({
  clienteId: id,
  cursor,
})

export const esquemaMcpPacotesCliente = z.object({
  clienteId: id,
  status: z.enum(["ATIVO", "ESGOTADO", "VENCIDO", "CANCELADO", "todos"]).optional(),
  cursor,
})

export const esquemaMcpPacoteExtrato = z.object({
  pacoteId: id,
  clienteId: id.optional(),
})

export const esquemaMcpEstoqueProdutos = z.object({
  busca: z.string().trim().max(80).optional(),
  abaixoDoMinimo: booleanoFlexivel,
  cursor,
})

export const esquemaMcpLotes = z
  .object({
    insumoId: id.optional(),
    produtoId: id.optional(),
  })
  .refine((query) => !(query.insumoId && query.produtoId), "Informe insumoId ou produtoId, nunca os dois.")

export const esquemaMcpMovimentacoesInsumo = z.object({
  insumoId: id,
  cursor,
})

export const esquemaMcpReceitas = z.object({
  busca: z.string().trim().max(80).optional(),
  cursor,
})

export const esquemaMcpReceita = z.object({
  id,
})

export const esquemaMcpAlergenicos = z.object({
  produtoId: id,
})

export const esquemaMcpNutricao = z.object({
  id,
  tipo: z.enum(["produto", "receita"]).optional(),
})

export const esquemaMcpCompras = z.object({
  cursor,
})

export const esquemaMcpCompra = z.object({
  id,
})

export const esquemaMcpFornecedores = z.object({
  busca: z.string().trim().max(100).optional(),
  cursor,
})

export const esquemaMcpOrdemDoDia = z.object({
  data: data.optional(),
})

export const esquemaMcpCardapio = z.object({
  data: data.optional(),
})

export const esquemaMcpComparativo = z.object({
  busca: z.string().trim().max(80).optional(),
  marca: z.string().trim().max(80).optional(),
  listaId: id.optional(),
})

export const esquemaMcpPeriodoProducao = z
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

export const esquemaMcpPixPedido = z.object({
  numero: z.coerce.number().int().positive().max(1_000_000),
})

export const esquemaMcpMensagemPedido = z.object({
  numero: z.coerce.number().int().positive().max(1_000_000),
  evento: z.enum([
    "PEDIDO_RECEBIDO",
    "PEDIDO_CONFIRMADO",
    "EM_PRODUCAO",
    "PRONTO",
    "SAIU_PARA_ENTREGA",
    "ENTREGUE",
    "CANCELADO",
    "LEMBRETE_PAGAMENTO",
  ]),
})
