import { z } from "zod"

import type { TipoOperacao } from "@/lib/generated/prisma/enums"

export const CHAVES_DE_TERMOS = ["cardapio", "produto", "pedido"] as const

export type ChaveDeTermo = (typeof CHAVES_DE_TERMOS)[number]
export interface TermoDaMarca {
  singular: string
  plural: string
}
export type TermosDaMarca = Record<ChaveDeTermo, TermoDaMarca>

const esquemaTermo = z.object({
  singular: z.string().trim().min(2, "Use ao menos 2 caracteres.").max(30, "Use no máximo 30 caracteres."),
  plural: z.string().trim().min(2, "Use ao menos 2 caracteres.").max(30, "Use no máximo 30 caracteres."),
})

export const esquemaTermosDaMarca = z.object({
  cardapio: esquemaTermo,
  produto: esquemaTermo,
  pedido: esquemaTermo,
})

const TERMOS_PADRAO: Readonly<Record<TipoOperacao, TermosDaMarca>> = {
  MARMITA_FIT: {
    cardapio: { singular: "Cardápio", plural: "Cardápios" },
    produto: { singular: "Marmita", plural: "Marmitas" },
    pedido: { singular: "Pedido", plural: "Pedidos" },
  },
  MARMITA_TRADICIONAL: {
    cardapio: { singular: "Cardápio", plural: "Cardápios" },
    produto: { singular: "Marmita", plural: "Marmitas" },
    pedido: { singular: "Pedido", plural: "Pedidos" },
  },
  DOCERIA: {
    cardapio: { singular: "Catálogo", plural: "Catálogos" },
    produto: { singular: "Produto", plural: "Produtos" },
    pedido: { singular: "Encomenda", plural: "Encomendas" },
  },
  OUTRO: {
    cardapio: { singular: "Cardápio", plural: "Cardápios" },
    produto: { singular: "Produto", plural: "Produtos" },
    pedido: { singular: "Pedido", plural: "Pedidos" },
  },
}

/** Resolve o vocabulário mostrado ao cliente; JSON inválido nunca altera a interface. */
export function termosDaMarca(tipo: TipoOperacao, personalizados: unknown): TermosDaMarca {
  const padrao = TERMOS_PADRAO[tipo]
  const resultado = esquemaTermosDaMarca.safeParse(personalizados)
  return resultado.success ? resultado.data : padrao
}

export function termoDaMarca(termos: TermosDaMarca, chave: ChaveDeTermo, quantidade = 1): string {
  return quantidade === 1 ? termos[chave].singular : termos[chave].plural
}
