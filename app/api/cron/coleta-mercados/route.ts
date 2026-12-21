import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"

import { env } from "@/lib/config/env"
import { naoAutenticado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { executarColetaDeMercados } from "@/lib/services/plataforma/coleta-mercados"

export const maxDuration = 300

export const GET = rota(async ({ request }) => {
  const segredo = env().CRON_SECRET
  if (!segredo) throw naoAutenticado()
  const esperado = Buffer.from(`Bearer ${segredo}`)
  const recebido = Buffer.from(request.headers.get("authorization") ?? "")
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) throw naoAutenticado()
  const resultado = await executarColetaDeMercados({ origem: "cron" })
  return NextResponse.json(resultado, { status: 200, headers: { "Cache-Control": "no-store" } })
})
