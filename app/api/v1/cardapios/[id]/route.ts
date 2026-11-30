import { NextResponse } from "next/server"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaSalvarCardapio } from "@/lib/schemas/cardapio"
import { atualizarCardapio, excluirCardapio, obterCardapio } from "@/lib/services/cardapios"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }
const PAPEIS_CARDAPIO = ["DONO", "GERENTE"] as const

export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_CARDAPIO)
  const menu = await obterCardapio(contexto.tenantId, params.id)
  if (!menu) throw naoEncontrado("Cardápio")
  return NextResponse.json(menu)
})

export const PUT = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_CARDAPIO)
  await atualizarCardapio(contexto.tenantId, contexto.userId, params.id, esquemaSalvarCardapio.parse(corpo))
  return NextResponse.json({ ok: true })
})

export const DELETE = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_CARDAPIO)
  await excluirCardapio(contexto.tenantId, contexto.userId, params.id)
  return NextResponse.json({ ok: true })
})
