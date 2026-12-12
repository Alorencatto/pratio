import { NextResponse } from "next/server"
import { z } from "zod"

import { rota } from "@/lib/http/rota"
import { vincularMerchantIfood } from "@/lib/services/integracoes/ifood/conexoes"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

const esquema = z.object({
  tenantId: z.string().min(1),
  merchantIdExterno: z.string().min(1),
  nomeLoja: z.string().trim().max(200).optional(),
})

export const POST = rota(async ({ corpo }) => {
  const admin = await exigirSuperAdminNaApi()
  const dados = esquema.parse(corpo)
  const conexao = await vincularMerchantIfood({
    ...dados,
    vinculadaPorId: admin.userId,
  })
  return NextResponse.json({
    ok: true,
    id: conexao.id,
    tenantId: conexao.tenantId,
    merchantIdExterno: conexao.merchantIdExterno,
    status: conexao.status,
  })
})
