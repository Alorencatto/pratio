import { NextResponse } from "next/server"

import { PAPEIS_DE_CLIENTES } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaCliente, esquemaFiltrosClientes } from "@/lib/schemas/cliente"
import { criarCliente, listarClientes } from "@/lib/services/clientes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const GET = rota(async ({ request }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_DE_CLIENTES])
  const filtros = esquemaFiltrosClientes.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  return NextResponse.json(await listarClientes(c.tenantId, filtros))
})

export const POST = rota(async ({ corpo }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_DE_CLIENTES])
  const dados = esquemaCliente.parse(corpo)
  const criado = await criarCliente(c.tenantId, dados, { userId: c.userId, papel: c.papel })
  return NextResponse.json(criado, { status: 201 })
})
