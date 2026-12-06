import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaOrdensDoPeriodo } from "@/lib/schemas/producao"
import { gerarOrdensDoPeriodo } from "@/lib/services/ordens-producao"
import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"

/** RF-510: gera as ordens diárias dos dias do período de uma vez (só com Estoque). */
export const POST = rota(async ({ corpo }) => {
  const { tenantId } = await exigirEstoqueNaApi()
  const periodo = esquemaOrdensDoPeriodo.parse(corpo)
  return NextResponse.json(await gerarOrdensDoPeriodo(tenantId, periodo))
})
