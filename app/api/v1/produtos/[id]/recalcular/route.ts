import { NextResponse } from "next/server"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { recalcularProduto } from "@/lib/services/produtos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { z } from "zod"
interface Params extends Record<string, string> { id: string }
export const POST = rota<Params>(async ({ corpo, params }) => { const c = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO]); const { aplicarPrecoSugerido } = z.object({ aplicarPrecoSugerido: z.boolean().optional() }).parse(corpo ?? {}); return NextResponse.json(await recalcularProduto(c.tenantId, c.userId, params.id, aplicarPrecoSugerido ?? false)) })
