import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaContagemInicial } from "@/lib/schemas/contagem-inicial-estoque"
import {
  listarInsumosParaContagemInicial,
  registrarContagemInicial,
} from "@/lib/services/contagem-inicial-estoque"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** #197: lista insumos das receitas para a contagem inicial (passo opcional do onboarding). */
export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  return NextResponse.json(await listarInsumosParaContagemInicial(contexto.tenantId, contexto.papel))
})

/** #197: ativa Estoque e grava saldos iniciais com movimentos auditados. */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const dados = esquemaContagemInicial.parse(corpo)
  return NextResponse.json(
    await registrarContagemInicial(contexto.tenantId, contexto.userId, contexto.papel, dados),
    { status: 201 },
  )
})
