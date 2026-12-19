import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"

import { env } from "@/lib/config/env"
import { naoAutenticado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { CRON_RECORRENCIAS, registrarExecucaoCron } from "@/lib/services/plataforma/execucoes-cron"
import { gerarPedidosRecorrentes } from "@/lib/services/plataforma/gerar-pedidos-recorrentes"

async function recusar() {
  await registrarExecucaoCron(CRON_RECORRENCIAS, "NAO_AUTORIZADO").catch(() => undefined)
  throw naoAutenticado()
}

export const GET = rota(async ({ request }) => {
  const segredo = env().CRON_SECRET
  if (!segredo) {
    await recusar()
    throw naoAutenticado()
  }
  const esperado = Buffer.from(`Bearer ${segredo}`)
  const recebido = Buffer.from(request.headers.get("authorization") ?? "")
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) {
    await recusar()
    throw naoAutenticado()
  }
  try {
    const resultado = await gerarPedidosRecorrentes()
    await registrarExecucaoCron(CRON_RECORRENCIAS, resultado.falhas ? "FALHA" : "OK", resultado)
    return NextResponse.json(resultado, { status: resultado.falhas ? 500 : 200, headers: { "Cache-Control": "no-store" } })
  } catch (erro) {
    await registrarExecucaoCron(CRON_RECORRENCIAS, "FALHA").catch(() => undefined)
    throw erro
  }
})
