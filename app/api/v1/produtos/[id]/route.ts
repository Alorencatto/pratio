import { NextResponse } from "next/server"
import { podeVerCusto, PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaProduto } from "@/lib/schemas/produto"
import { atualizarProduto, desativarProduto, obterProduto } from "@/lib/services/produtos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const GET = rota<Params>(async ({ params }) => { const c = await exigirContextoDoTenantNaApi(); const p = await obterProduto(c.tenantId, params.id, podeVerCusto(c.papel)); if (!p) throw naoEncontrado("Produto"); return NextResponse.json(p) })
export const PUT = rota<Params>(async ({ corpo, params }) => { const c = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO]); await atualizarProduto(c.tenantId, c.userId, params.id, esquemaProduto.parse(corpo)); return NextResponse.json({ ok: true }) })
export const DELETE = rota<Params>(async ({ params }) => { const c = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO]); await desativarProduto(c.tenantId, params.id); return NextResponse.json({ ok: true }) })
