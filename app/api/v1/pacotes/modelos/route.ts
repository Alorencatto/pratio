import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaFiltrosModelosPacote, esquemaModeloPacote } from "@/lib/schemas/pacote"
import {
  criarModeloPacote,
  exigirGestaoDeModelosPacote,
  listarModelosPacote,
} from "@/lib/services/pacotes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const url = new URL(request.url)
  const filtros = esquemaFiltrosModelosPacote.parse(Object.fromEntries(url.searchParams))
  return NextResponse.json(await listarModelosPacote(contexto.tenantId, filtros))
})

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirGestaoDeModelosPacote(contexto.papel)
  const dados = esquemaModeloPacote.parse(corpo)
  const criado = await criarModeloPacote(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json(criado, { status: 201 })
})
