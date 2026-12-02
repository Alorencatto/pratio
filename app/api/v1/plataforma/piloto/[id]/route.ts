import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaOperacaoDoPiloto } from "@/lib/schemas/piloto"
import { listarPixDoPiloto, operarNegocioDoPiloto } from "@/lib/services/plataforma/piloto"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const PATCH = rota<{ id: string }>(async ({ corpo, params }) => {
  const { userId } = await exigirSuperAdminNaApi()
  return NextResponse.json(await operarNegocioDoPiloto(userId, params.id, esquemaOperacaoDoPiloto.parse(corpo)))
})

export const GET = rota<{ id: string }>(async ({ params }) => {
  await exigirSuperAdminNaApi()
  return NextResponse.json({ pagamentos: await listarPixDoPiloto(params.id) })
})
