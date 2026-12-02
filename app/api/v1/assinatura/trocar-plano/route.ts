import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaTrocaDePlano } from "@/lib/schemas/assinatura"
import { trocarPlanoSaas } from "@/lib/services/assinatura-saas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  const dados = esquemaTrocaDePlano.parse(corpo)
  return NextResponse.json({ assinatura: await trocarPlanoSaas(contexto.tenantId, dados.codigo) })
})
