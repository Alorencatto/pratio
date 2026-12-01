import { NextResponse } from "next/server"

import { PAPEIS_DE_ENTREGAS } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaAtualizarEntrega } from "@/lib/schemas/entrega"
import { atualizarEntrega } from "@/lib/services/entregas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

export const PATCH = rota<Params>(async ({ params, corpo }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_DE_ENTREGAS])
  const dados = esquemaAtualizarEntrega.parse(corpo)
  const resultado = await atualizarEntrega(
    c.tenantId,
    { userId: c.userId, papel: c.papel },
    params.id,
    dados,
  )
  return NextResponse.json(resultado)
})
