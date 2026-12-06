import { NextResponse } from "next/server"

import { semPermissao } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaPeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { obterFechamentoFinanceiro } from "@/lib/services/financeiro"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  if (!podeVerCusto(contexto.papel) || !contexto.modulos.includes("FINANCEIRO")) throw semPermissao()
  const url = new URL(request.url)
  const periodo = esquemaPeriodoFinanceiro.parse({
    de: url.searchParams.get("de") ?? undefined,
    ate: url.searchParams.get("ate") ?? undefined,
  })
  return NextResponse.json(await obterFechamentoFinanceiro(contexto.tenantId, periodo))
})
