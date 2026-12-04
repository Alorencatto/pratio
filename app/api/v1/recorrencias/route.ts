import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { alterarRecorrencia, comandoRecorrencia, PAPEIS_RECORRENCIA } from "@/lib/services/recorrencias"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const POST = rota(async ({ corpo }) => {
  const sessao = await exigirContextoDoTenantNaApi(PAPEIS_RECORRENCIA)
  return NextResponse.json(await alterarRecorrencia(sessao.tenantId, sessao.userId, comandoRecorrencia.parse(corpo)))
})
