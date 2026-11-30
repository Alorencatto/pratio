import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaCliente, esquemaFiltrosClientes } from "@/lib/schemas/cliente"
import { criarCliente, listarClientes } from "@/lib/services/clientes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

const PAPEIS_CLIENTES = ["DONO", "GERENTE", "ATENDENTE"] as const
export const GET = rota(async ({ request }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_CLIENTES])
  return NextResponse.json(await listarClientes(c.tenantId, esquemaFiltrosClientes.parse(Object.fromEntries(new URL(request.url).searchParams))))
})
export const POST = rota(async ({ corpo }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_CLIENTES])
  return NextResponse.json(await criarCliente(c.tenantId, esquemaCliente.parse(corpo)), { status: 201 })
})
