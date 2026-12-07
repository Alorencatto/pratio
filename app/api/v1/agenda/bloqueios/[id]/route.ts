import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_AGENDA } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { excluirBloqueio } from "@/lib/services/agenda"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }

export const DELETE = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_AGENDA)
  await excluirBloqueio(contexto.tenantId, contexto.userId, params.id)
  return NextResponse.json({ ok: true })
})
