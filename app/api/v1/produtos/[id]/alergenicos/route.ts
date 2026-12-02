import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaRevisaoAlergenicosProduto } from "@/lib/schemas/alergenicos"
import { derivarAlergenicosDoProduto, obterAlergenicosDoProduto, revisarAlergenicosDoProduto } from "@/lib/services/alergenicos"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> { id: string }
const PRIVADO = { "Cache-Control": "private, no-store" }

export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirNutricaoNaApi()
  return NextResponse.json(await obterAlergenicosDoProduto(contexto.tenantId, params.id), { headers: PRIVADO })
})

export const POST = rota<Params>(async ({ params }) => {
  const contexto = await exigirNutricaoNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  return NextResponse.json(await derivarAlergenicosDoProduto(contexto.tenantId, params.id), { headers: PRIVADO })
})

export const PATCH = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirNutricaoNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  return NextResponse.json(await revisarAlergenicosDoProduto(contexto.tenantId, contexto.userId, params.id, esquemaRevisaoAlergenicosProduto.parse(corpo)), { headers: PRIVADO })
})
