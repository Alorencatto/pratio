import { NextResponse } from "next/server"

import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaMarcarComprados } from "@/lib/schemas/lista-compras"
import { marcarComprados, obterLista } from "@/lib/services/listas-compras"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

/** RF-504: lê o snapshot da lista. Cozinha recebe a lista sem nenhum campo de custo (D50). */
export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  return NextResponse.json(await obterLista(contexto.tenantId, contexto.papel, params.id))
})

/** RF-504: marca ou desmarca itens como comprados. Não altera quantidades, embalagens nem custos. */
export const PUT = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const dados = esquemaMarcarComprados.parse(corpo)
  return NextResponse.json(await marcarComprados(contexto.tenantId, { userId: contexto.userId, papel: contexto.papel }, params.id, dados))
})
