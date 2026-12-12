import type { PapelMembro } from "@/lib/generated/prisma/enums"

/** Quem cadastra e altera insumos, receitas e produtos (seção 8.4). Cozinha só vê. */
export const PAPEIS_QUE_EDITAM_CATALOGO: readonly PapelMembro[] = ["DONO", "GERENTE"]

/** Custo e margem aparecem só para quem edita o catálogo (seção 8.4: "Ver custo e margem"). */
export function podeVerCusto(papel: PapelMembro): boolean {
  return PAPEIS_QUE_EDITAM_CATALOGO.includes(papel)
}

export function podeEditarCatalogo(papel: PapelMembro): boolean {
  return PAPEIS_QUE_EDITAM_CATALOGO.includes(papel)
}

/**
 * Produção planejada e lista de compras (RF-501–504 e RF-508, D50/ADR 0014): Dono e Gerente veem
 * custos; Cozinha usa produção e lista sem custos; Atendente e Entregador não acessam.
 */
export const PAPEIS_DE_PRODUCAO: readonly PapelMembro[] = ["DONO", "GERENTE", "COZINHA"]

export function podeAcessarProducao(papel: PapelMembro): boolean {
  return PAPEIS_DE_PRODUCAO.includes(papel)
}

/** Cadastro completo de clientes e consentimentos (RF-701–703): Cozinha e Entregador não acessam. */
export const PAPEIS_DE_CLIENTES: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE"]

export function podeAcessarClientes(papel: PapelMembro): boolean {
  return PAPEIS_DE_CLIENTES.includes(papel)
}

/** Modelos de pacote (CRUD): só quem edita catálogo/configuração. */
export function podeGerenciarModelosDePacote(papel: PapelMembro): boolean {
  return PAPEIS_QUE_EDITAM_CATALOGO.includes(papel)
}

/** Venda, extrato e abatimento de pacote no pedido (RF-415). */
export const PAPEIS_DE_PACOTES: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE"]

export function podeOperarPacotes(papel: PapelMembro): boolean {
  return PAPEIS_DE_PACOTES.includes(papel)
}

/** Agenda de entregas do dia (RF-603): Cozinha não acessa; Entregador vê apenas entregas elegíveis. */
export const PAPEIS_DE_ENTREGAS: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE", "ENTREGADOR"]

export function podeAcessarEntregas(papel: PapelMembro): boolean {
  return PAPEIS_DE_ENTREGAS.includes(papel)
}

/** Agenda mensal (RF-416): Entregador não acessa. */
export const PAPEIS_DA_AGENDA: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE", "COZINHA"]

export function podeAcessarAgenda(papel: PapelMembro): boolean {
  return PAPEIS_DA_AGENDA.includes(papel)
}

/** Faturamento previsto da agenda segue quem opera pedidos (Cozinha não vê valores). */
export function podeVerValoresDaAgenda(papel: PapelMembro): boolean {
  return papel === "DONO" || papel === "GERENTE" || papel === "ATENDENTE"
}

export const PAPEIS_QUE_EDITAM_AGENDA: readonly PapelMembro[] = ["DONO", "GERENTE"]

export function podeEditarAgenda(papel: PapelMembro): boolean {
  return PAPEIS_QUE_EDITAM_AGENDA.includes(papel)
}

export const PAPEIS_DE_ESTOQUE = ["DONO", "GERENTE", "COZINHA"] as const

export function podeAcessarEstoque(papel: PapelMembro) {
  return PAPEIS_DE_ESTOQUE.some((permitido) => permitido === papel)
}

/** Conexão e mapeamento de canais de venda externos (#128). Revogar é só do Dono. */
export const PAPEIS_DE_INTEGRACOES: readonly PapelMembro[] = ["DONO", "GERENTE"]

export function podeGerenciarIntegracoes(papel: PapelMembro): boolean {
  return PAPEIS_DE_INTEGRACOES.includes(papel)
}

/** Tokens MCP em Configurações → Assistente → Conectar IA (#187). */
export function podeGerenciarTokensMcp(papel: PapelMembro): boolean {
  return PAPEIS_DE_INTEGRACOES.includes(papel)
}
