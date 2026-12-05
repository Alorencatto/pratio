import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { obterCompra } from "@/lib/services/compras-registradas"
import { exigirCompraNaApi } from "@/lib/tenant/guard-estoque"

export const GET = rota<{ id: string }>(async ({ params }) => {
  const { tenantId } = await exigirCompraNaApi()
  return NextResponse.json(await obterCompra(tenantId, params.id))
})
