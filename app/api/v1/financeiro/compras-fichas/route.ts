import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaPeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { obterComprasVsFichas } from "@/lib/services/compras-vs-fichas"
import { exigirFinanceiroNaApi } from "@/lib/tenant/guard-financeiro"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirFinanceiroNaApi()
  const periodo = esquemaPeriodoFinanceiro.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  return NextResponse.json(await obterComprasVsFichas(tenantId, periodo))
})
