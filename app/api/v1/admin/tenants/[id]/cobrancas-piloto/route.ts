import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaCobrancaPiloto } from "@/lib/schemas/backoffice"
import { listarAuditoriaDoTenant, registrarCobrancaPiloto } from "@/lib/services/plataforma/backoffice"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

/** RF-010 (#27): lista cobranças manuais Pix do piloto registradas para o tenant. */
export const GET = rota<{ id: string }>(async ({ params }) => {
  await exigirSuperAdminNaApi()
  const auditoria = await listarAuditoriaDoTenant(params.id)
  const cobrancas = auditoria.eventos.filter((e) => e.entidade === "CobrancaPiloto")
  return NextResponse.json({ tenant: auditoria.tenant, cobrancas })
})

/** RF-010 (#27): registra pagamento manual via Pix do piloto (imutável em AuditLog). */
export const POST = rota<{ id: string }>(async ({ corpo, params }) => {
  const ator = await exigirSuperAdminNaApi()
  const dados = esquemaCobrancaPiloto.parse(corpo)
  const cobranca = await registrarCobrancaPiloto(params.id, dados, ator.userId)
  return NextResponse.json(cobranca, { status: 201 })
})
