import { NextResponse } from "next/server"
import { z } from "zod"

import { rota } from "@/lib/http/rota"
import { concederCreditosExtrasAssistente } from "@/lib/services/assistente/cota"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

const esquema = z.object({
  quantidade: z.number().int().min(1).max(100_000),
  motivo: z.string().trim().min(5).max(240),
})

/** POST /api/v1/plataforma/negocios/[id]/creditos-assistente — créditos extras auditados (#180). */
export const POST = rota(async ({ corpo, params }) => {
  const { userId } = await exigirSuperAdminNaApi()
  const dados = esquema.parse(corpo)
  return NextResponse.json(
    await concederCreditosExtrasAssistente({
      tenantId: params.id,
      concedidoPorId: userId,
      quantidade: dados.quantidade,
      motivo: dados.motivo,
    }),
  )
})
