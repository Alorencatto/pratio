import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaAtualizarOrdem } from "@/lib/schemas/producao"
import { atualizarOrdem } from "@/lib/services/ordens-producao"
import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"

export const PATCH = rota<{ id: string }>(async ({ params, corpo }) => {
  const { tenantId, userId } = await exigirEstoqueNaApi()
  return NextResponse.json(await atualizarOrdem(tenantId, userId, params.id, esquemaAtualizarOrdem.parse(corpo)))
})
