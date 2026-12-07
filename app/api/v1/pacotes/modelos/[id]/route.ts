import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaModeloPacote } from "@/lib/schemas/pacote"
import {
  atualizarModeloPacote,
  desativarModeloPacote,
  exigirGestaoDeModelosPacote,
  obterModeloPacote,
} from "@/lib/services/pacotes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  return NextResponse.json(await obterModeloPacote(contexto.tenantId, params.id))
})

export const PUT = rota(async ({ params, corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirGestaoDeModelosPacote(contexto.papel)
  const dados = esquemaModeloPacote.parse(corpo)
  return NextResponse.json(await atualizarModeloPacote(contexto.tenantId, contexto.userId, params.id, dados))
})

export const DELETE = rota(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirGestaoDeModelosPacote(contexto.papel)
  return NextResponse.json(await desativarModeloPacote(contexto.tenantId, contexto.userId, params.id))
})
