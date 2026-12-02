import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaOperacaoDeAssinatura } from "@/lib/schemas/plataforma-assinatura"
import { operarAssinaturaNaPlataforma } from "@/lib/services/plataforma/assinaturas"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const POST = rota(async ({ corpo, params }) => {
  const { userId } = await exigirSuperAdminNaApi()
  return NextResponse.json(await operarAssinaturaNaPlataforma(userId, params.id, esquemaOperacaoDeAssinatura.parse(corpo)))
})
