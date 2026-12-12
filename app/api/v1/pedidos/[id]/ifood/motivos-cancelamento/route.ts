import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { listarMotivosCancelamentoIfood } from "@/lib/services/integracoes/ifood/acoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }

export const GET = rota<Params>(async ({ params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE", "COZINHA", "ENTREGADOR"])
  const motivos = await listarMotivosCancelamentoIfood(c.tenantId, params.id)
  return NextResponse.json({ itens: motivos })
})
