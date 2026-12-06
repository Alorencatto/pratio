import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirAcessoACustosIndiretos, listarHistoricoDoCusto } from "@/lib/services/custos-indiretos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota<{ id: string }>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirAcessoACustosIndiretos(contexto.papel)
  return NextResponse.json({ itens: await listarHistoricoDoCusto(contexto.tenantId, params.id) })
})