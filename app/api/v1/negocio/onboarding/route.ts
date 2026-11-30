import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaOnboarding } from "@/lib/schemas/negocio"
import { concluirOnboarding } from "@/lib/services/onboarding"

/** RF-003: conclui a configuração inicial (nome, endereço, tipo e padrões). Uma única vez. */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  const dados = esquemaOnboarding.parse(corpo)
  await concluirOnboarding(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json({ ok: true, destino: "/hoje" }, { status: 201 })
})
