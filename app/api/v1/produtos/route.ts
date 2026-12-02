import { NextResponse, after } from "next/server"
import { podeVerCusto, PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaFiltrosProdutos, esquemaProduto } from "@/lib/schemas/produto"
import { criarProduto, listarProdutos } from "@/lib/services/produtos"
import { registrarEvento } from "@/lib/services/eventos"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const c = await exigirContextoDoTenantNaApi()
  return NextResponse.json(
    await listarProdutos(
      c.tenantId,
      esquemaFiltrosProdutos.parse(Object.fromEntries(new URL(request.url).searchParams)),
      podeVerCusto(c.papel),
    ),
  )
})

export const POST = rota(async ({ corpo }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  const id = await criarProduto(c.tenantId, c.userId, esquemaProduto.parse(corpo))
  
  after(() => registrarEvento(c.tenantId, "produto_criado"))
  
  return NextResponse.json({ id }, { status: 201 })
})
