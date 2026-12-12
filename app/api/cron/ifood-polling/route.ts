import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"

import { env } from "@/lib/config/env"
import { naoAutenticado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { criarClienteIfood } from "@/lib/integrations/ifood/cliente-ifood"
import { listarMerchantsIfoodAtivos } from "@/lib/services/integracoes/ifood/conexoes"
import { ingerirEventoIfood } from "@/lib/services/integracoes/ifood/ingerir-evento"
import { processarEventoIfood } from "@/lib/services/integracoes/ifood/processar-evento"

/**
 * Polling de reserva (~5 min). Agendar no n8n com CRON_SECRET (Hobby não tem cron sub-diário).
 * Ack só depois de persistir o evento.
 */
export const POST = rota(async ({ request }) => {
  const segredo = env().CRON_SECRET
  if (!segredo) throw naoAutenticado()
  const esperado = Buffer.from(`Bearer ${segredo}`)
  const recebido = Buffer.from(request.headers.get("authorization") ?? "")
  if (recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) throw naoAutenticado()

  if (!env().IFOOD_CLIENT_ID || !env().IFOOD_CLIENT_SECRET) {
    return NextResponse.json({ ok: true, ignorado: true, motivo: "IFOOD_NAO_CONFIGURADO" })
  }

  const merchants = await listarMerchantsIfoodAtivos()
  if (!merchants.length) {
    return NextResponse.json({ ok: true, eventos: 0, processados: 0 })
  }

  const cliente = criarClienteIfood()
  const eventos = await cliente.pollingEventos(merchants)
  const idsParaAck: string[] = []
  let processados = 0
  let falhas = 0

  for (const evento of eventos) {
    const ingestao = await ingerirEventoIfood(evento)
    if (!ingestao.aceito) continue
    idsParaAck.push(ingestao.eventoId)
    if (ingestao.duplicado || !ingestao.normalizado) continue
    try {
      await processarEventoIfood(ingestao.registroId, ingestao.normalizado, cliente)
      processados += 1
    } catch {
      falhas += 1
    }
  }

  if (idsParaAck.length) {
    await cliente.acknowledgment(idsParaAck)
  }

  return NextResponse.json(
    { ok: falhas === 0, eventos: eventos.length, processados, falhas, ack: idsParaAck.length },
    { status: falhas ? 500 : 200, headers: { "Cache-Control": "no-store" } },
  )
}, { csrf: false })
