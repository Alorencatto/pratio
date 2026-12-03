import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaFiltrosCardapios, esquemaSalvarCardapio } from "@/lib/schemas/cardapio"
import { criarCardapio, listarCardapios } from "@/lib/services/cardapios"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

const PAPEIS_CARDAPIO = ["DONO", "GERENTE"] as const

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_CARDAPIO)
  return NextResponse.json(await listarCardapios(contexto.tenantId, esquemaFiltrosCardapios.parse(Object.fromEntries(new URL(request.url).searchParams))))
})

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_CARDAPIO)
  return NextResponse.json(await criarCardapio(contexto.tenantId, contexto.userId, esquemaSalvarCardapio.parse(corpo)), { status: 201 })
})
