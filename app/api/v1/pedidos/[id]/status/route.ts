import { NextResponse } from "next/server"
import type { StatusPedido } from "@/lib/generated/prisma/enums"
import { rota } from "@/lib/http/rota"
import { esquemaStatusPedido } from "@/lib/schemas/pedido"
import { transicionarStatus } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE", "COZINHA", "ENTREGADOR"])
  const { para } = esquemaStatusPedido.parse(corpo)
  await transicionarStatus(c.tenantId, { userId: c.userId, papel: c.papel }, params.id, para as StatusPedido)
  return NextResponse.json({ ok: true })
})
