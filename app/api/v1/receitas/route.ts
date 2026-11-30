import { NextResponse } from "next/server"
import { podeVerCusto, PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaFiltrosReceitas, esquemaReceita } from "@/lib/schemas/receita"
import { criarReceita, listarReceitas } from "@/lib/services/receitas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const filtros = esquemaFiltrosReceitas.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarReceitas(contexto.tenantId, filtros, podeVerCusto(contexto.papel)))
})
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  return NextResponse.json({ id: await criarReceita(contexto.tenantId, contexto.userId, esquemaReceita.parse(corpo)) }, { status: 201 })
})
