import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { confirmarPedidoIfood } from "@/lib/services/integracoes/ifood/acoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }

export const POST = rota<Params>(async ({ params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE", "COZINHA", "ENTREGADOR"])
  const resultado = await confirmarPedidoIfood(c.tenantId, { userId: c.userId, papel: c.papel }, params.id)
  return NextResponse.json(resultado)
})
