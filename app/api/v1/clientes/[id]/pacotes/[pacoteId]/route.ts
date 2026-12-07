import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirOperacaoDePacote, extratoDoPacote } from "@/lib/services/pacotes"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { ErroDeNegocio } from "@/lib/http/erros"

export const GET = rota(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  exigirOperacaoDePacote(contexto.papel)
  const negocio = await obterNegocio(contexto.tenantId)
  const extrato = await extratoDoPacote(
    contexto.tenantId,
    params.pacoteId,
    negocio?.timezone ?? "America/Sao_Paulo",
  )
  if (extrato.pacote.clienteId !== params.id) {
    throw new ErroDeNegocio(404, "NAO_ENCONTRADO", "Pacote não encontrado para este cliente.")
  }
  return NextResponse.json(extrato)
})
