import { NextResponse } from "next/server"

import { PAPEIS_DE_INTEGRACOES } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaMcpCriarToken } from "@/lib/schemas/mcp"
import { criarTokenMcp, listarTokensMcp } from "@/lib/services/plataforma/assistente-tokens-mcp"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** GET /api/v1/assistente/tokens-mcp — lista tokens MCP do tenant (Dono: todos; Gerente: próprios). */
export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_INTEGRACOES)
  return NextResponse.json(await listarTokensMcp(contexto.tenantId, contexto.userId, contexto.papel))
})

/** POST /api/v1/assistente/tokens-mcp — cria token; o valor em claro só nesta resposta. */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_INTEGRACOES)
  const { nome } = esquemaMcpCriarToken.parse(corpo)
  const criado = await criarTokenMcp(contexto.tenantId, contexto.userId, contexto.papel, nome)
  return NextResponse.json(criado, { status: 201 })
})
