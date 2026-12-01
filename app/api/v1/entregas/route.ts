import { NextResponse } from "next/server"

import type { ISODateString } from "@/lib/domain/datas"
import { PAPEIS_DE_ENTREGAS } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaFiltrosEntregas } from "@/lib/schemas/entrega"
import { listarEntregasDoDia } from "@/lib/services/entregas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_DE_ENTREGAS])
  const filtros = esquemaFiltrosEntregas.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  return NextResponse.json(
    await listarEntregasDoDia(c.tenantId, c.papel, filtros.data as ISODateString | undefined),
  )
})
