import { NextResponse } from "next/server"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { duplicarProduto } from "@/lib/services/produtos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ params }) => { const c = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO]); return NextResponse.json({ id: await duplicarProduto(c.tenantId, c.userId, params.id) }, { status: 201 }) })
