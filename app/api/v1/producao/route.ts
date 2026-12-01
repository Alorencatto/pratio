import { NextResponse } from "next/server"

import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaPeriodoDeProducao } from "@/lib/schemas/producao"
import { obterProducaoDoPeriodo } from "@/lib/services/producao"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** RF-502: necessidade planejada por produto e data. Dono/Gerente com custo; Cozinha sem custo (D50). */
export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const periodo = esquemaPeriodoDeProducao.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await obterProducaoDoPeriodo(contexto.tenantId, contexto.papel, periodo))
})
