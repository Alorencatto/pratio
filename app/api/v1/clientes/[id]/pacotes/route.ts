import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaFiltrosPacotesCliente, esquemaVenderPacote } from "@/lib/schemas/pacote"
import {
  exigirOperacaoDePacote,
  listarPacotesDoCliente,
  venderPacote,
} from "@/lib/services/pacotes"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  exigirOperacaoDePacote(contexto.papel)
  const url = new URL(request.url)
  const filtros = esquemaFiltrosPacotesCliente.parse(Object.fromEntries(url.searchParams))
  const negocio = await obterNegocio(contexto.tenantId)
  return NextResponse.json(
    await listarPacotesDoCliente(
      contexto.tenantId,
      params.id,
      negocio?.timezone ?? "America/Sao_Paulo",
      filtros,
    ),
  )
})

export const POST = rota(async ({ params, corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  exigirOperacaoDePacote(contexto.papel)
  const dados = esquemaVenderPacote.parse(corpo)
  const negocio = await obterNegocio(contexto.tenantId)
  const vendido = await venderPacote(
    contexto.tenantId,
    { userId: contexto.userId, papel: contexto.papel },
    params.id,
    dados,
    negocio?.timezone ?? "America/Sao_Paulo",
  )
  return NextResponse.json(vendido, { status: 201 })
})
