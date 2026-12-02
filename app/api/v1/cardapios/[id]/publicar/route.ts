import { NextResponse, after } from "next/server"
import { rota } from "@/lib/http/rota"
import { publicarCardapio } from "@/lib/services/cardapios"
import { registrarEvento } from "@/lib/services/eventos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  await publicarCardapio(contexto.tenantId, contexto.userId, params.id)
  
  after(() => registrarEvento(contexto.tenantId, "cardapio_publicado"))
  
  return NextResponse.json({ ok: true })
})
