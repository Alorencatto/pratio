import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { despublicarCardapio } from "@/lib/services/cardapios"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  await despublicarCardapio(contexto.tenantId, contexto.userId, params.id)
  return NextResponse.json({ ok: true })
})
