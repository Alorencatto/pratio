import { NextResponse } from "next/server"

import { hojeNoFuso } from "@/lib/domain/datas"
import { rota } from "@/lib/http/rota"
import { esquemaAtualizarCustoIndireto } from "@/lib/schemas/custo-indireto"
import {
  atualizarCustoIndireto,
  desativarCustoIndireto,
  exigirAcessoACustosIndiretos,
  obterCustoIndireto,
} from "@/lib/services/custos-indiretos"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota<{ id: string }>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirAcessoACustosIndiretos(contexto.papel)
  const negocio = await obterNegocio(contexto.tenantId)
  const referencia = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")
  return NextResponse.json(await obterCustoIndireto(contexto.tenantId, params.id, referencia))
})

export const PUT = rota<{ id: string }>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirAcessoACustosIndiretos(contexto.papel)
  const dados = esquemaAtualizarCustoIndireto.parse(corpo)
  return NextResponse.json(await atualizarCustoIndireto(contexto.tenantId, contexto.userId, params.id, dados))
})

export const DELETE = rota<{ id: string }>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  exigirAcessoACustosIndiretos(contexto.papel)
  return NextResponse.json(await desativarCustoIndireto(contexto.tenantId, contexto.userId, params.id))
})
