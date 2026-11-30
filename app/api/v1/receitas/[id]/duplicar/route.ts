import { NextResponse } from "next/server"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { duplicarReceita } from "@/lib/services/receitas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  return NextResponse.json({ id: await duplicarReceita(contexto.tenantId, contexto.userId, params.id) }, { status: 201 })
})
