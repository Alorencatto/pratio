import { NextResponse } from "next/server"

import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaRegistrarRendimentos } from "@/lib/schemas/rendimento-real"
import { listarRendimentosEsperados, registrarRendimentos } from "@/lib/services/rendimento-real"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** Rendimento esperado das receitas do dia, sem custo (#204). */
export const GET = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const url = new URL(request.url)
  const producao = url.searchParams.getAll("produto").map((par) => {
    const [produtoId, quantidade] = par.split(":")
    return { produtoId: produtoId ?? "", quantidade: Number(quantidade) }
  }).filter((item) => item.produtoId && Number.isFinite(item.quantidade))
  return NextResponse.json({ itens: await listarRendimentosEsperados(contexto.tenantId, producao) })
})

/** Grava o rendimento real informado na cozinha. A ficha permanece igual (#204). */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const dados = esquemaRegistrarRendimentos.parse(corpo)
  return NextResponse.json(await registrarRendimentos(contexto.tenantId, contexto.userId, dados))
})
