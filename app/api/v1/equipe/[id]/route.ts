import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaAtualizarMembro } from "@/lib/schemas/equipe"
import { atualizarMembro } from "@/lib/services/equipe"

type Params = { id: string }

export const PATCH = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  await atualizarMembro(contexto.tenantId, contexto.userId, params.id, esquemaAtualizarMembro.parse(corpo))
  return NextResponse.json({ ok: true })
})
