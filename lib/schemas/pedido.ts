import { z } from "zod"
import { ehDataValida } from "@/lib/domain/datas"
import { esquemaAbatimentoItem } from "@/lib/schemas/pacote"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"

const endereco = z.object({ logradouro: z.string().trim().min(2), numero: z.string().trim().max(20).optional(), complemento: z.string().trim().max(80).optional(), bairro: z.string().trim().min(2), cidade: z.string().trim().min(2), uf: z.string().trim().length(2).transform((v) => v.toUpperCase()), cep: z.string().trim().max(9).optional(), referencia: z.string().trim().max(120).optional() })
const desconto = z.discriminatedUnion("tipo", [z.object({ tipo: z.literal("VALOR"), centavos: z.number().int().min(0) }), z.object({ tipo: z.literal("PERCENTUAL"), percent: z.number().min(0).max(100) })])
const camposPedido = {
  itens: z.array(z.object({ produtoId: z.string().min(1), quantidade: z.number().int().min(1).max(999), observacao: z.string().trim().max(200).optional() })).min(1).max(60),
  tipoEntrega: z.enum(["RETIRADA", "ENTREGA"]), dataEntrega: z.string().refine(ehDataValida, "Informe uma data válida."),
  janelaInicio: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(), janelaFim: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
  enderecoEntrega: endereco.nullable().optional(), taxaEntregaCentavos: z.number().int().min(0), desconto: desconto.optional(), descontoMotivo: z.string().trim().min(3).max(200).optional(), observacoes: z.string().trim().max(500).optional(),
  abatimentosPacote: z.array(esquemaAbatimentoItem).max(60).optional(),
  aceitarAvisos: z.boolean().optional(),
}
const base = z.object(camposPedido).superRefine((d, ctx) => {
  if (d.tipoEntrega === "ENTREGA" && !d.enderecoEntrega) ctx.addIssue({ code: "custom", path: ["enderecoEntrega"], message: "Informe o endereço de entrega." })
  if (d.tipoEntrega === "RETIRADA" && d.taxaEntregaCentavos !== 0) ctx.addIssue({ code: "custom", path: ["taxaEntregaCentavos"], message: "A retirada não tem taxa de entrega." })
  if (d.janelaInicio && d.janelaFim && d.janelaInicio >= d.janelaFim) ctx.addIssue({ code: "custom", path: ["janelaFim"], message: "O fim da janela deve ser depois do início." })
  if (d.desconto && (!d.descontoMotivo || d.descontoMotivo.length < 3)) ctx.addIssue({ code: "custom", path: ["descontoMotivo"], message: "Informe o motivo do desconto (mínimo 3 caracteres)." })
})
export const esquemaCriarPedido = base.extend({ clienteId: z.string().min(1), confirmarAoCriar: z.boolean().default(false) })
export const esquemaAtualizarPedido = base
export const esquemaStatusPedido = z.object({ para: z.enum(["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"]), motivo: z.string().trim().min(3).max(200).optional() })
export const esquemaCancelamentoPedido = z.object({ motivo: z.string().trim().min(3).max(200, "O motivo pode ter no máximo 200 caracteres.") })
export const esquemaPagamentoPedido = z.object({ metodo: z.enum(["PIX", "DINHEIRO", "CARTAO", "TRANSFERENCIA", "OUTRO"]), valorCentavos: z.number().int().positive(), pagoEm: z.string().datetime().optional() })
export const esquemaEstornoPedido = z.object({ motivo: z.string().trim().min(3).max(200) })
export const esquemaDescontoDoPedido = z.object({ desconto, motivo: z.string().trim().min(3).max(200) })
export const esquemaDuplicarPedido = z.object({ dataEntrega: z.string().refine(ehDataValida, "Informe uma data válida.") })
export const esquemaFiltrosDePedidos = z.object({ de: z.string().refine(ehDataValida).optional(), ate: z.string().refine(ehDataValida).optional(), status: z.string().optional(), pagamento: z.enum(["PENDENTE", "PARCIAL", "PAGO", "ESTORNADO"]).optional(), clienteId: z.string().optional(), busca: z.string().trim().max(80).optional(), cursor: z.string().optional(), limite: z.coerce.number().int().min(1).max(200).default(LIMITE_PADRAO_LISTA), visao: z.enum(["lista", "kanban"]).optional() }).refine((d) => !d.de || !d.ate || d.de <= d.ate, { message: "A data inicial deve ser anterior à final.", path: ["de"] })
export const esquemaEventoDeMensagem = z.object({ evento: z.enum(["PEDIDO_RECEBIDO", "PEDIDO_CONFIRMADO", "EM_PRODUCAO", "PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE", "CANCELADO", "LEMBRETE_PAGAMENTO"]) })
export type DadosCriarPedido = z.infer<typeof esquemaCriarPedido>
export type DadosAtualizarPedido = z.infer<typeof esquemaAtualizarPedido>
export type FiltrosDePedidos = z.infer<typeof esquemaFiltrosDePedidos>
