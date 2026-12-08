import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaEdicaoDePlano } from "@/lib/schemas/plataforma-assinatura"
import { atualizarPlanoPlataforma, obterPlanoPlataforma } from "@/lib/services/plataforma/planos"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ params }) => {
  await exigirSuperAdminNaApi()
  return NextResponse.json(await obterPlanoPlataforma(params.id))
})

export const PATCH = rota(async ({ corpo, params }) => {
  const { userId } = await exigirSuperAdminNaApi()
  return NextResponse.json(await atualizarPlanoPlataforma(userId, params.id, esquemaEdicaoDePlano.parse(corpo)))
})
