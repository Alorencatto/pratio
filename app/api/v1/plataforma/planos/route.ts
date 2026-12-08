import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { listarPlanosPlataforma } from "@/lib/services/plataforma/planos"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  await exigirSuperAdminNaApi()
  return NextResponse.json({ itens: await listarPlanosPlataforma() })
})
