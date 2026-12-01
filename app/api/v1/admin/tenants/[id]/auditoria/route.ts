import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { listarAuditoriaDoTenant } from "@/lib/services/plataforma/backoffice"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

/** RF-010 (#27): consulta trilha imutável de suporte, status e cobranças do piloto. */
export const GET = rota<{ id: string }>(async ({ params }) => {
  await exigirSuperAdminNaApi()
  const dados = await listarAuditoriaDoTenant(params.id)
  return NextResponse.json(dados)
})
