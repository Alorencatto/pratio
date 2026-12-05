import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaCompra, esquemaListaComprasRegistradas, esquemaOrigemLista } from "@/lib/schemas/compra"
import { listarComprasRegistradas, registrarCompra, registrarCompraDaLista } from "@/lib/services/compras-registradas"
import { exigirCompraNaApi } from "@/lib/tenant/guard-estoque"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirCompraNaApi()
  const { cursor, limite } = esquemaListaComprasRegistradas.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarComprasRegistradas(tenantId, cursor, limite))
})

export const POST = rota(async ({ corpo }) => {
  const { tenantId, userId } = await exigirCompraNaApi()
  const resultado = corpo && typeof corpo === "object" && "itensDaLista" in corpo
    ? await registrarCompraDaLista(tenantId, userId, esquemaOrigemLista.parse(corpo))
    : await registrarCompra(tenantId, userId, esquemaCompra.parse(corpo))
  return NextResponse.json(resultado, { status: resultado.repetida ? 200 : 201 })
})
