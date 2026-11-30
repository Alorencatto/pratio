import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { podeVerCusto, PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaFiltrosInsumos, esquemaInsumo } from "@/lib/schemas/insumo"
import { criarInsumo, listarInsumos } from "@/lib/services/insumos"

/** RF-101 e RF-104: listagem por cursor. Qualquer membro lista; custo só para quem edita o catálogo. */
export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const filtros = esquemaFiltrosInsumos.parse(Object.fromEntries(new URL(request.url).searchParams))
  const resultado = await listarInsumos(contexto.tenantId, filtros, podeVerCusto(contexto.papel))
  return NextResponse.json(resultado)
})

/** RF-101: cadastro. Só Dono e Gerente (seção 8.4). */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  const dados = esquemaInsumo.parse(corpo)
  const id = await criarInsumo(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json({ id }, { status: 201 })
})
