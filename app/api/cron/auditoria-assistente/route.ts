import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"

import { env } from "@/lib/config/env"
import { naoAutenticado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { expurgarTextoDoAssistente } from "@/lib/services/plataforma/expurgar-texto-assistente"

export const GET = rota(async ({ request }) => {
  const segredo = env().CRON_SECRET
  if (!segredo) throw naoAutenticado()
  const esperado = Buffer.from(`Bearer ${segredo}`)
  const recebido = Buffer.from(request.headers.get("authorization") ?? "")
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) throw naoAutenticado()

  return NextResponse.json(await expurgarTextoDoAssistente(), { headers: { "Cache-Control": "no-store" } })
})
