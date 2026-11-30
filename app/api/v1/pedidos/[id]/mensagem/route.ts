import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaEventoDeMensagem } from "@/lib/schemas/pedido"
import { montarMensagem } from "@/lib/services/mensagens-de-pedido"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const GET = rota<Params>(async ({ request, params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const evento = esquemaEventoDeMensagem.parse({ evento: new URL(request.url).searchParams.get("evento") }).evento
  return NextResponse.json(await montarMensagem(c.tenantId, params.id, evento))
})
