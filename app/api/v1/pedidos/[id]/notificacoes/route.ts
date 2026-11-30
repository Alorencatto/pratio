import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaEventoDeMensagem } from "@/lib/schemas/pedido"
import { registrarEnvioDeMensagem } from "@/lib/services/mensagens-de-pedido"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ corpo, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const { evento } = esquemaEventoDeMensagem.parse(corpo)
  return NextResponse.json(await registrarEnvioDeMensagem(c.tenantId, c.userId, params.id, evento), { status: 201 })
})
