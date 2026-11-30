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
