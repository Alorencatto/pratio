import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaConviteDoPiloto } from "@/lib/schemas/piloto"
import { convidarNegocioDoPiloto } from "@/lib/services/plataforma/piloto"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const POST = rota(async ({ corpo }) => {
  const { userId } = await exigirSuperAdminNaApi()
  return NextResponse.json(await convidarNegocioDoPiloto(userId, esquemaConviteDoPiloto.parse(corpo)), { status: 201 })
})
