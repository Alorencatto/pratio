import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaAlterarStatusTenant } from "@/lib/schemas/backoffice"
import { alterarStatusDoTenant } from "@/lib/services/plataforma/backoffice"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

/** RF-010 (#27): altera status do tenant e/ou assinatura (somente superAdmin). */
export const PATCH = rota<{ id: string }>(async ({ corpo, params }) => {
  const ator = await exigirSuperAdminNaApi()
  const dados = esquemaAlterarStatusTenant.parse(corpo)
  await alterarStatusDoTenant(params.id, dados, ator.userId)
  return NextResponse.json({ ok: true })
})
