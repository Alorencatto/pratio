import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaRecebimento } from "@/lib/schemas/compra"
import { receberCompra } from "@/lib/services/compras-registradas"
import { exigirCompraNaApi } from "@/lib/tenant/guard-estoque"

export const POST = rota<{ id: string }>(async ({ params, corpo }) => {
  const { tenantId, userId } = await exigirCompraNaApi()
  return NextResponse.json(await receberCompra(tenantId, userId, params.id, esquemaRecebimento.parse(corpo)))
})
