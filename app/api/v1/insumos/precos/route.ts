import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaPrecosEmLote } from "@/lib/schemas/insumo"
import { atualizarPrecosEmLote } from "@/lib/services/insumos"

/** RF-110: atualização de preços em lote (seção 11.2: `PATCH /v1/insumos/precos`). */
export const PATCH = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  const dados = esquemaPrecosEmLote.parse(corpo)
  const resultado = await atualizarPrecosEmLote(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json({ ok: true, ...resultado })
})
