import { NextResponse } from "next/server"
import { z } from "zod"

import { gravarCookieSuporte, lerCookieSuporte } from "@/lib/auth/cookies"
import { DURACAO_SUPORTE_SEGUNDOS, encerrarSuporte, iniciarSuporte } from "@/lib/auth/suporte"
import { rota } from "@/lib/http/rota"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

const esquema = z.object({ tenantId: z.string().min(1), motivo: z.string().trim().min(5).max(300) })

export const POST = rota(async ({ corpo }) => {
  const { userId, sessaoId } = await exigirSuperAdminNaApi()
  const { tenantId, motivo } = esquema.parse(corpo)
  const anterior = await lerCookieSuporte()
  if (anterior) await encerrarSuporte(userId, sessaoId, anterior)
  const token = await iniciarSuporte(userId, sessaoId, tenantId, motivo)
  await gravarCookieSuporte(token, DURACAO_SUPORTE_SEGUNDOS)
  return NextResponse.json({ destino: "/hoje" }, { status: 201 })
})

export const DELETE = rota(async () => {
  const { userId, sessaoId } = await exigirSuperAdminNaApi()
  const token = await lerCookieSuporte()
  if (token) await encerrarSuporte(userId, sessaoId, token)
  await gravarCookieSuporte("", 0)
  return NextResponse.json({ destino: "/admin" })
})
