import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { naoEncontrado } from "@/lib/http/erros"
import { podeVerCusto, PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaInsumo } from "@/lib/schemas/insumo"
import { atualizarInsumo, desativarInsumo, obterInsumo } from "@/lib/services/insumos"

interface Params extends Record<string, string> {
  id: string
}

export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const insumo = await obterInsumo(contexto.tenantId, params.id, podeVerCusto(contexto.papel))
  if (!insumo) throw naoEncontrado("Insumo")
  return NextResponse.json(insumo)
})

/** RF-101 e RF-103: edição. Mudança de preço entra no histórico e na auditoria. */
export const PUT = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  const dados = esquemaInsumo.parse(corpo)
  const resultado = await atualizarInsumo(contexto.tenantId, contexto.userId, params.id, dados)
  return NextResponse.json({ ok: true, ...resultado })
})

/** Exclusão é desativação (soft delete, seção 9.1). */
export const DELETE = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  await desativarInsumo(contexto.tenantId, params.id)
  return NextResponse.json({ ok: true })
})
