import { NextResponse } from "next/server"
import { z } from "zod"
import { CABECALHO_CSV, LIMITE_CSV } from "@/lib/domain/csv-de-insumos"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { importarInsumos } from "@/lib/services/importacao-de-insumos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async () => {
  await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  return new NextResponse(`\uFEFF${CABECALHO_CSV}\r\nFarinha;INGREDIENTE;KG;1;8,50;1;1;;criar\r\n`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="modelo-insumos.csv"' },
  })
})

export const POST = rota(async ({ corpo }) => {
  const { tenantId, userId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const { csv, revisao } = z.object({ csv: z.string().min(1).max(LIMITE_CSV), revisao: z.string().regex(/^[a-f0-9]{64}$/).optional() }).parse(corpo)
  return NextResponse.json(await importarInsumos(tenantId, userId, csv, revisao))
})
