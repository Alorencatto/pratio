import type { PapelMembro, StatusPedido, TipoEntrega, EventoNotificacao } from "@/lib/generated/prisma/enums"
const TRANSICOES: Record<StatusPedido, StatusPedido[]> = {
  PENDENTE: ["CONFIRMADO", "CANCELADO"], CONFIRMADO: ["EM_PRODUCAO", "CANCELADO"],
  EM_PRODUCAO: ["PRONTO", "CANCELADO"], PRONTO: ["SAIU_PARA_ENTREGA", "ENTREGUE", "CANCELADO"],
  SAIU_PARA_ENTREGA: ["ENTREGUE"], ENTREGUE: [], CANCELADO: [],
}
/** Passos para trás (ADR 0012): desfazem um avanço feito por engano. `CANCELADO` continua terminal. */
const RETROCESSOS: Record<StatusPedido, StatusPedido[]> = {
  PENDENTE: [], CONFIRMADO: ["PENDENTE"], EM_PRODUCAO: ["CONFIRMADO"], PRONTO: ["EM_PRODUCAO"],
  SAIU_PARA_ENTREGA: ["PRONTO"], ENTREGUE: ["PRONTO", "SAIU_PARA_ENTREGA"], CANCELADO: [],
}
const PAPEIS: Partial<Record<`${StatusPedido}:${StatusPedido}`, PapelMembro[]>> = {
  "PENDENTE:CONFIRMADO": ["DONO", "GERENTE", "ATENDENTE"], "CONFIRMADO:EM_PRODUCAO": ["DONO", "GERENTE", "COZINHA"],
  "EM_PRODUCAO:PRONTO": ["DONO", "GERENTE", "COZINHA"], "PRONTO:SAIU_PARA_ENTREGA": ["DONO", "GERENTE", "ATENDENTE", "ENTREGADOR"],
  "PRONTO:ENTREGUE": ["DONO", "GERENTE", "ATENDENTE", "ENTREGADOR"], "SAIU_PARA_ENTREGA:ENTREGUE": ["DONO", "GERENTE", "ATENDENTE", "ENTREGADOR"],
  "PENDENTE:CANCELADO": ["DONO", "GERENTE", "ATENDENTE"], "CONFIRMADO:CANCELADO": ["DONO", "GERENTE", "ATENDENTE"],
  "EM_PRODUCAO:CANCELADO": ["DONO", "GERENTE", "ATENDENTE"], "PRONTO:CANCELADO": ["DONO", "GERENTE", "ATENDENTE"],
  // Para trás: quem fez o avanço pode desfazê-lo; reabrir um pedido entregue é só do Dono (seção 10.9).
  "CONFIRMADO:PENDENTE": ["DONO", "GERENTE", "ATENDENTE"], "EM_PRODUCAO:CONFIRMADO": ["DONO", "GERENTE", "COZINHA"],
  "PRONTO:EM_PRODUCAO": ["DONO", "GERENTE", "COZINHA"], "SAIU_PARA_ENTREGA:PRONTO": ["DONO", "GERENTE", "ATENDENTE", "ENTREGADOR"],
  "ENTREGUE:PRONTO": ["DONO"], "ENTREGUE:SAIU_PARA_ENTREGA": ["DONO"],
}
export function podeTransicionar(de: StatusPedido, para: StatusPedido, tipoEntrega: TipoEntrega, papel: PapelMembro): { ok: true } | { ok: false; code: string; motivo: string } {
  const existe = TRANSICOES[de].includes(para) || RETROCESSOS[de].includes(para)
  const incompativelComEntrega =
    (para === "SAIU_PARA_ENTREGA" && tipoEntrega !== "ENTREGA") ||
    (de === "PRONTO" && para === "ENTREGUE" && tipoEntrega !== "RETIRADA") ||
    (de === "ENTREGUE" && para === "PRONTO" && tipoEntrega !== "RETIRADA")
  if (!existe || incompativelComEntrega) return { ok: false, code: "TRANSICAO_INVALIDA", motivo: "Essa mudança de status não é permitida." }
  if (!PAPEIS[`${de}:${para}`]?.includes(papel)) return { ok: false, code: "SEM_PERMISSAO", motivo: "Seu perfil não pode alterar o status deste pedido." }
  return { ok: true }
}
/** Avanços e cancelamento permitidos agora (nunca inclui passos para trás). */
export function proximosStatus(status: StatusPedido, tipo: TipoEntrega, papel: PapelMembro): StatusPedido[] { return TRANSICOES[status].filter((p) => podeTransicionar(status, p, tipo, papel).ok) }
/** Status anteriores para onde o pedido pode voltar. */
export function statusAnteriores(status: StatusPedido, tipo: TipoEntrega, papel: PapelMembro): StatusPedido[] { return RETROCESSOS[status].filter((p) => podeTransicionar(status, p, tipo, papel).ok) }
/** Todos os destinos possíveis, na ordem do menu: avançar, voltar e, por último, cancelar. */
export function destinosPossiveis(status: StatusPedido, tipo: TipoEntrega, papel: PapelMembro): StatusPedido[] {
  const avancos = proximosStatus(status, tipo, papel)
  return [...avancos.filter((s) => s !== "CANCELADO"), ...statusAnteriores(status, tipo, papel), ...avancos.filter((s) => s === "CANCELADO")]
}
export const ehRetrocesso = (de: StatusPedido, para: StatusPedido) => RETROCESSOS[de].includes(para)
export function eventoDeNotificacaoDoStatus(status: StatusPedido): EventoNotificacao | null { return ({ CONFIRMADO: "PEDIDO_CONFIRMADO", EM_PRODUCAO: "EM_PRODUCAO", PRONTO: "PRONTO", SAIU_PARA_ENTREGA: "SAIU_PARA_ENTREGA", ENTREGUE: "ENTREGUE", CANCELADO: "CANCELADO" } as Partial<Record<StatusPedido, EventoNotificacao>>)[status] ?? null }
export const ehTerminal = (s: StatusPedido) => s === "ENTREGUE" || s === "CANCELADO"
export const podeEditarItens = (s: StatusPedido) => s === "PENDENTE" || s === "CONFIRMADO"
export const podeCancelar = (s: StatusPedido) => ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO"].includes(s)
