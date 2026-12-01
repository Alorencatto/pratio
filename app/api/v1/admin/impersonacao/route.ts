import { NextResponse } from "next/server"

import { gravarCookieImpersonacao, limparCookieImpersonacao } from "@/lib/auth/cookies"
import { rota } from "@/lib/http/rota"
import { esquemaIniciarImpersonacao } from "@/lib/schemas/backoffice"
import { encerrarImpersonacaoSuporte, iniciarImpersonacaoSuporte } from "@/lib/services/plataforma/backoffice"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

/** RF-010 (#27): inicia impersonação auditada de suporte (motivo obrigatório, 30 min). */
export const POST = rota(async ({ corpo }) => {
  const ator = await exigirSuperAdminNaApi()
  const { tenantId, motivo } = esquemaIniciarImpersonacao.parse(corpo)
  const { token, expiraEm, tenant } = await iniciarImpersonacaoSuporte(tenantId, motivo, ator)
  await gravarCookieImpersonacao(token)
  return NextResponse.json({ ok: true, tenant, expiraEm, destino: "/hoje" })
})

/** RF-010 (#27): encerra impersonação ativa e registra o encerramento na auditoria. */
export const DELETE = rota(async () => {
  const ator = await exigirSuperAdminNaApi()
  await encerrarImpersonacaoSuporte(ator)
  await limparCookieImpersonacao()
  return NextResponse.json({ ok: true, destino: "/admin" })
})
