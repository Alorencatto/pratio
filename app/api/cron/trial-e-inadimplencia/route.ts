import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"

import { env } from "@/lib/config/env"
import { naoAutenticado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { expirarTrialsVencidos, suspenderInadimplentesVencidos } from "@/lib/services/plataforma/expiracao-de-trial"

export const GET = rota(async ({ request }) => {
  const segredo = env().CRON_SECRET
  if (!segredo) throw naoAutenticado()
  const esperado = Buffer.from(`Bearer ${segredo}`)
  const recebido = Buffer.from(request.headers.get("authorization") ?? "")
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) throw naoAutenticado()
  const [trials, inadimplentes] = await Promise.all([expirarTrialsVencidos(), suspenderInadimplentesVencidos()])
  return NextResponse.json({ trials, inadimplentes }, { headers: { "Cache-Control": "no-store" } })
})
