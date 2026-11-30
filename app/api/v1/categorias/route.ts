import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaCategoriaDeInsumo } from "@/lib/schemas/insumo"
import { criarCategoriaDeInsumo, listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"

/** RF-104: categorias de insumo. Endpoint fora da seção 11.2 (registrado na ADR 0007). */
export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi()
  return NextResponse.json({ itens: await listarCategoriasDeInsumo(contexto.tenantId) })
})

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  const dados = esquemaCategoriaDeInsumo.parse(corpo)
  const categoria = await criarCategoriaDeInsumo(contexto.tenantId, dados.nome)
  return NextResponse.json(categoria, { status: 201 })
})
