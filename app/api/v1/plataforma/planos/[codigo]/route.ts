import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaAtualizacaoDePlano, esquemaCodigoDePlano } from "@/lib/schemas/plataforma-planos"
import { atualizarPlanoSaas } from "@/lib/services/plataforma/planos"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

/** PATCH /api/v1/plataforma/planos/[codigo] — edita limites/preço/módulos (RF-010). */
export const PATCH = rota(async ({ corpo, params }) => {
  const { userId } = await exigirSuperAdminNaApi()
  const codigo = esquemaCodigoDePlano.parse(params.codigo)
  const dados = esquemaAtualizacaoDePlano.parse(corpo)
  return NextResponse.json(await atualizarPlanoSaas(userId, codigo, dados))
})
