import { NextResponse } from "next/server"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { obterCliente } from "@/lib/services/clientes"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
interface Params extends Record<string, string> { id: string }
export const GET = rota<Params>(async ({ params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE", "ATENDENTE"])
  const cliente = await obterCliente(c.tenantId, params.id)
  if (!cliente) throw naoEncontrado("Cliente")
  return NextResponse.json(cliente)
})
