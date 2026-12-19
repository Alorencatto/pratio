import type { PapelMembro } from "@/lib/generated/prisma/enums"

import { podeAcessarClientes } from "./permissoes"

/** Quantidade máxima de resultados por grupo (pedido, cliente, produto). */
export const LIMITE_POR_GRUPO_BUSCA = 5

/** Tamanho máximo do termo, alinhado à busca das listas. */
export const TAMANHO_MAXIMO_TERMO_BUSCA = 80

export type GrupoBuscaGlobal = "pedido" | "cliente" | "produto"

export interface PedidoBuscaGlobal {
  id: string
  numero: number
  clienteNome: string
  clienteTelefone: string | null
}

export interface ClienteBuscaGlobal {
  id: string
  nome: string
  telefone: string
}

export interface ProdutoBuscaGlobal {
  id: string
  nome: string
}

export interface ResultadoBuscaGlobal {
  pedidos: PedidoBuscaGlobal[]
  clientes: ClienteBuscaGlobal[]
  produtos: ProdutoBuscaGlobal[]
}

export function termoDeBuscaNormalizado(termo: string): string {
  return termo.trim().slice(0, TAMANHO_MAXIMO_TERMO_BUSCA)
}

/** Número do pedido quando o termo é `#12` ou `12`. */
export function numeroDoPedidoNaBusca(termo: string): number | undefined {
  const limpo = termoDeBuscaNormalizado(termo).replace(/^#/, "")
  if (!/^\d+$/.test(limpo)) return undefined
  const numero = Number(limpo)
  return Number.isSafeInteger(numero) && numero > 0 ? numero : undefined
}

export function digitosDaBusca(termo: string): string {
  return termoDeBuscaNormalizado(termo).replace(/\D/g, "")
}

/** Cadastro de clientes: Cozinha e Entregador não buscam esse grupo (seção 8.4). */
export function podeBuscarClientes(papel: PapelMembro): boolean {
  return podeAcessarClientes(papel)
}

/** Telefone some para quem não vê o cadastro de clientes (D45). */
export function podeVerTelefoneNaBusca(papel: PapelMembro): boolean {
  return podeAcessarClientes(papel)
}

export function resultadoBuscaVazio(): ResultadoBuscaGlobal {
  return { pedidos: [], clientes: [], produtos: [] }
}

export function buscaGlobalSemResultado(resultado: ResultadoBuscaGlobal): boolean {
  return resultado.pedidos.length === 0 && resultado.clientes.length === 0 && resultado.produtos.length === 0
}
