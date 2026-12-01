import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { obterMetricasDeProdutoDaPlataforma } from "@/lib/services/plataforma/metricas"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

/** Seção 17 (#37): métricas agregadas de ativação, tempo até 1º cardápio, retenção W4 e custo. */
export const GET = rota(async () => {
  await exigirSuperAdminNaApi()
  const metricas = await obterMetricasDeProdutoDaPlataforma()
  return NextResponse.json(metricas)
})
