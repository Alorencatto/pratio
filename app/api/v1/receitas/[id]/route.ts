import { NextResponse } from "next/server"
import { podeVerCusto, PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaReceita } from "@/lib/schemas/receita"
import { atualizarReceita, desativarReceita, obterReceita } from "@/lib/services/receitas"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi()
  const receita = await obterReceita(contexto.tenantId, params.id, podeVerCusto(contexto.papel))
  if (!receita) throw naoEncontrado("Receita")
  return NextResponse.json(receita)
})
export const PUT = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  await atualizarReceita(contexto.tenantId, contexto.userId, params.id, esquemaReceita.parse(corpo))
  return NextResponse.json({ ok: true })
})
export const DELETE = rota<Params>(async ({ params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  await desativarReceita(contexto.tenantId, params.id)
  return NextResponse.json({ ok: true })
})
