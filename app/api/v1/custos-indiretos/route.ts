import { NextResponse } from "next/server"

import { hojeNoFuso } from "@/lib/domain/datas"
import { rota } from "@/lib/http/rota"
import { esquemaCustoIndireto, esquemaFiltrosCustosIndiretos } from "@/lib/schemas/custo-indireto"
import {
  criarCustoIndireto,
  exigirAcessoACustosIndiretos,
  listarCustosIndiretos,
} from "@/lib/services/custos-indiretos"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirAcessoACustosIndiretos(contexto.papel)
  const url = new URL(request.url)
  const filtros = esquemaFiltrosCustosIndiretos.parse(Object.fromEntries(url.searchParams))
  const negocio = await obterNegocio(contexto.tenantId)
  const referencia = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")
  return NextResponse.json(await listarCustosIndiretos(contexto.tenantId, filtros, referencia))
})

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirAcessoACustosIndiretos(contexto.papel)
  const dados = esquemaCustoIndireto.parse(corpo)
  const criado = await criarCustoIndireto(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json(criado, { status: 201 })
})
