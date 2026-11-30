import type { PapelMembro, StatusPedido, TipoEntrega, EventoNotificacao } from "@/lib/generated/prisma/enums"
const TRANSICOES: Record<StatusPedido, StatusPedido[]> = {
  PENDENTE: ["CONFIRMADO", "CANCELADO"], CONFIRMADO: ["EM_PRODUCAO", "CANCELADO"],
  EM_PRODUCAO: ["PRONTO", "CANCELADO"], PRONTO: ["SAIU_PARA_ENTREGA", "ENTREGUE", "CANCELADO"],
  SAIU_PARA_ENTREGA: ["ENTREGUE"], ENTREGUE: [], CANCELADO: [],
}
const PAPEIS: Partial<Record<`${StatusPedido}:${StatusPedido}`, PapelMembro[]>> = {
  "PENDENTE:CONFIRMADO": ["DONO", "GERENTE", "ATENDENTE"], "CONFIRMADO:EM_PRODUCAO": ["DONO", "GERENTE", "COZINHA"],
  "EM_PRODUCAO:PRONTO": ["DONO", "GERENTE", "COZINHA"], "PRONTO:SAIU_PARA_ENTREGA": ["DONO", "GERENTE", "ATENDENTE", "ENTREGADOR"],
  "PRONTO:ENTREGUE": ["DONO", "GERENTE", "ATENDENTE", "ENTREGADOR"], "SAIU_PARA_ENTREGA:ENTREGUE": ["DONO", "GERENTE", "ATENDENTE", "ENTREGADOR"],
  "PENDENTE:CANCELADO": ["DONO", "GERENTE", "ATENDENTE"], "CONFIRMADO:CANCELADO": ["DONO", "GERENTE", "ATENDENTE"],
  "EM_PRODUCAO:CANCELADO": ["DONO", "GERENTE", "ATENDENTE"], "PRONTO:CANCELADO": ["DONO", "GERENTE", "ATENDENTE"],
}
export function podeTransicionar(de: StatusPedido, para: StatusPedido, tipoEntrega: TipoEntrega, papel: PapelMembro): { ok: true } | { ok: false; code: string; motivo: string } {
  if (!TRANSICOES[de].includes(para) || (para === "SAIU_PARA_ENTREGA" && tipoEntrega !== "ENTREGA") || (de === "PRONTO" && para === "ENTREGUE" && tipoEntrega !== "RETIRADA")) return { ok: false, code: "TRANSICAO_INVALIDA", motivo: "Essa mudança de status não é permitida." }
  if (!PAPEIS[`${de}:${para}`]?.includes(papel)) return { ok: false, code: "SEM_PERMISSAO", motivo: "Seu perfil não pode alterar o status deste pedido." }
  return { ok: true }
}
export function proximosStatus(status: StatusPedido, tipo: TipoEntrega, papel: PapelMembro): StatusPedido[] { return TRANSICOES[status].filter((p) => podeTransicionar(status, p, tipo, papel).ok) }
export function eventoDeNotificacaoDoStatus(status: StatusPedido): EventoNotificacao | null { return ({ CONFIRMADO: "PEDIDO_CONFIRMADO", EM_PRODUCAO: "EM_PRODUCAO", PRONTO: "PRONTO", SAIU_PARA_ENTREGA: "SAIU_PARA_ENTREGA", ENTREGUE: "ENTREGUE", CANCELADO: "CANCELADO" } as Partial<Record<StatusPedido, EventoNotificacao>>)[status] ?? null }
export const ehTerminal = (s: StatusPedido) => s === "ENTREGUE" || s === "CANCELADO"
export const podeEditarItens = (s: StatusPedido) => s === "PENDENTE" || s === "CONFIRMADO"
export const podeCancelar = (s: StatusPedido) => ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO"].includes(s)
