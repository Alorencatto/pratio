import { NextResponse } from "next/server"

import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import {
  aplicarRendimentoMedioNaFicha,
  obterResumoRendimentoDaReceita,
} from "@/lib/services/rendimento-real"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

/** #204: resumo da média dos últimos rendimentos (sem custo). */
export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  return NextResponse.json(await obterResumoRendimentoDaReceita(contexto.tenantId, params.id))
})

/** #204: aplica a média como novo rendimento da ficha (Dono/Gerente). */
export const POST = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  return NextResponse.json(
    await aplicarRendimentoMedioNaFicha(contexto.tenantId, contexto.userId, contexto.papel, params.id),
  )
})
