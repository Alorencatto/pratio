import { NextResponse } from "next/server"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { semPermissao } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaSimulacao } from "@/lib/schemas/produto"
import { simularPreco } from "@/lib/services/produtos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
export const POST = rota(async ({ corpo }) => { const c = await exigirContextoDoTenantNaApi(); if (!podeVerCusto(c.papel)) throw semPermissao(); return NextResponse.json(await simularPreco(c.tenantId, esquemaSimulacao.parse(corpo))) })
