import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirOperacaoDePacote, listarAlertasDePacotes } from "@/lib/services/pacotes"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  exigirOperacaoDePacote(contexto.papel)
  const negocio = await obterNegocio(contexto.tenantId)
  return NextResponse.json({
    itens: await listarAlertasDePacotes(contexto.tenantId, negocio?.timezone ?? "America/Sao_Paulo"),
  })
})
