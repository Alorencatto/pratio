import { NextResponse } from "next/server"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { semPermissao } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaCompra, esquemaListaComprasRegistradas } from "@/lib/schemas/compra"
import { listarComprasRegistradas, registrarCompra } from "@/lib/services/compras-registradas"
import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"

async function exigirCompra() {
  const contexto = await exigirEstoqueNaApi()
  if (!podeVerCusto(contexto.papel)) throw semPermissao()
  return contexto
}

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirCompra()
  const { cursor, limite } = esquemaListaComprasRegistradas.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarComprasRegistradas(tenantId, cursor, limite))
})

export const POST = rota(async ({ corpo }) => {
  const { tenantId, userId } = await exigirCompra()
  const resultado = await registrarCompra(tenantId, userId, esquemaCompra.parse(corpo))
  return NextResponse.json(resultado, { status: resultado.repetida ? 200 : 201 })
})
