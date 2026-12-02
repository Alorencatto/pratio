import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaPeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { obterMargensFinanceiras } from "@/lib/services/financeiro"
import { exigirFinanceiroNaApi } from "@/lib/tenant/guard-financeiro"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirFinanceiroNaApi()
  const periodo = esquemaPeriodoFinanceiro.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await obterMargensFinanceiras(tenantId, periodo))
})
