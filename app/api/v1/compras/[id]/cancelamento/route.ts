import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { cancelarCompra } from "@/lib/services/compras-registradas"
import { exigirCompraNaApi } from "@/lib/tenant/guard-estoque"

export const POST = rota<{ id: string }>(async ({ params }) => {
  const { tenantId, userId } = await exigirCompraNaApi()
  return NextResponse.json(await cancelarCompra(tenantId, userId, params.id))
})
