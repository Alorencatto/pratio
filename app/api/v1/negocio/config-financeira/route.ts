import { NextResponse } from "next/server"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { semPermissao } from "@/lib/http/erros"
import { esquemaConfigFinanceira } from "@/lib/schemas/config-financeira"
import { atualizarConfigFinanceira, obterConfigFinanceira } from "@/lib/services/config-financeira"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi()
  if (!podeVerCusto(contexto.papel)) throw semPermissao()
  return NextResponse.json(await obterConfigFinanceira(contexto.tenantId))
})

export const PUT = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  return NextResponse.json(await atualizarConfigFinanceira(contexto.tenantId, contexto.userId, esquemaConfigFinanceira.parse(corpo)))
})
