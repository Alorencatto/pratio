import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaNovaOrdem } from "@/lib/schemas/producao"
import { gerarOrdemDoDia, obterOrdemDoDia } from "@/lib/services/ordens-producao"
import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirEstoqueNaApi()
  const { data } = esquemaNovaOrdem.parse({ data: new URL(request.url).searchParams.get("data") })
  return NextResponse.json(await obterOrdemDoDia(tenantId, data))
})

export const POST = rota(async ({ corpo }) => {
  const { tenantId } = await exigirEstoqueNaApi()
  const { data, incluirPendentes } = esquemaNovaOrdem.parse(corpo)
  return NextResponse.json(await gerarOrdemDoDia(tenantId, data, incluirPendentes))
})
