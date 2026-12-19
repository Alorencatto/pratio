import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaAplicarRendimento } from "@/lib/schemas/rendimento-real"
import { aplicarRendimentoMedioNaFicha, obterResumoRendimentoDaReceita } from "@/lib/services/rendimento-real"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }

/** Média e desvio do rendimento real. Sem campos de custo (#204). */
export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO, "COZINHA"])
  return NextResponse.json(await obterResumoRendimentoDaReceita(contexto.tenantId, params.id))
})

/** Aplica a média na ficha só com confirmação explícita (#204). */
export const POST = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  esquemaAplicarRendimento.parse(corpo)
  return NextResponse.json(await aplicarRendimentoMedioNaFicha(contexto.tenantId, contexto.userId, params.id))
})
