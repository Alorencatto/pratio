import { NextResponse } from "next/server"
import { z } from "zod"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { listarHistoricoDeInsumo } from "@/lib/services/historico-de-insumo"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota<{ id: string }>(async ({ params, request }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const cursor = z.string().min(1).max(100).nullable().parse(new URL(request.url).searchParams.get("cursor"))
  return NextResponse.json(await listarHistoricoDeInsumo(tenantId, params.id, cursor ?? undefined))
})
