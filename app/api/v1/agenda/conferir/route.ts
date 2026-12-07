import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaConferirAgenda } from "@/lib/schemas/agenda"
import { conferirAgendaDoPedido } from "@/lib/services/agenda"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const dados = esquemaConferirAgenda.parse(corpo)
  return NextResponse.json({ avisos: await conferirAgendaDoPedido(contexto.tenantId, dados) })
})
