import { NextResponse } from "next/server"
import { z } from "zod"

import { rota } from "@/lib/http/rota"
import { cancelarPedidoIfood } from "@/lib/services/integracoes/ifood/acoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }

const esquema = z.object({
  cancellationCode: z.string().min(1),
  reason: z.string().trim().max(200).optional(),
})

export const POST = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE", "COZINHA", "ENTREGADOR"])
  const motivo = esquema.parse(corpo)
  const resultado = await cancelarPedidoIfood(c.tenantId, { userId: c.userId, papel: c.papel }, params.id, motivo)
  return NextResponse.json(resultado)
})
