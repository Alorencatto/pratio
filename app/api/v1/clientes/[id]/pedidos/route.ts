import { NextResponse } from "next/server"

import { PAPEIS_DE_CLIENTES } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaFiltrosPedidosCliente } from "@/lib/schemas/cliente"
import { listarPedidosDoCliente } from "@/lib/services/clientes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

export const GET = rota<Params>(async ({ params, request }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_DE_CLIENTES])
  const filtros = esquemaFiltrosPedidosCliente.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  return NextResponse.json(await listarPedidosDoCliente(c.tenantId, params.id, filtros))
})
