import { NextResponse } from "next/server"
import { z } from "zod"

import { rota } from "@/lib/http/rota"
import { anonimizarCliente } from "@/lib/services/privacidade-cliente"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

const esquemaAnonimizar = z.object({
  motivo: z.string().trim().min(5, "Informe o motivo da solicitação (mín. 5 caracteres).").max(300),
})

/** Seção 16 (#30): anonimiza dados pessoais de um cliente preservando agregados financeiros. */
export const POST = rota<{ id: string }>(async ({ corpo, params }) => {
  const ctx = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  const { motivo } = esquemaAnonimizar.parse(corpo)
  const resultado = await anonimizarCliente(ctx.tenantId, { userId: ctx.userId, papel: ctx.papel }, params.id, motivo)
  return NextResponse.json(resultado)
})
