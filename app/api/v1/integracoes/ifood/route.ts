import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { obterStatusConexaoIfood, revogarConexaoIfood } from "@/lib/services/integracoes/ifood/conexoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const status = await obterStatusConexaoIfood(c.tenantId)
  return NextResponse.json(status)
})

export const DELETE = rota(async () => {
  const c = await exigirContextoDoTenantNaApi(["DONO"])
  await revogarConexaoIfood(c.tenantId, c.userId)
  return NextResponse.json({ ok: true })
})
