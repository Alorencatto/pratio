import { NextResponse } from "next/server"

import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaRegistrarRendimento } from "@/lib/schemas/rendimento-real"
import { registrarRendimentoReal } from "@/lib/services/rendimento-real"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

/** #204: registra rendimento real medido na cozinha. */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const dados = esquemaRegistrarRendimento.parse(corpo)
  return NextResponse.json(
    await registrarRendimentoReal(contexto.tenantId, contexto.userId, contexto.papel, dados),
    { status: 201 },
  )
})
