import { NextResponse } from "next/server"

import { PAPEIS_DE_CLIENTES } from "@/lib/domain/permissoes"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaAtualizarCliente } from "@/lib/schemas/cliente"
import { atualizarCliente, obterCliente } from "@/lib/services/clientes"
import { anonimizarCliente } from "@/lib/services/privacidade-do-cliente"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

export const GET = rota<Params>(async ({ params }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_DE_CLIENTES])
  const cliente = await obterCliente(c.tenantId, params.id)
  if (!cliente) throw naoEncontrado("Cliente")
  return NextResponse.json(cliente)
})

export const PUT = rota<Params>(async ({ params, corpo }) => {
  const c = await exigirContextoDoTenantNaApi([...PAPEIS_DE_CLIENTES])
  const dados = esquemaAtualizarCliente.parse(corpo)
  const atualizado = await atualizarCliente(c.tenantId, params.id, dados, {
    userId: c.userId,
    papel: c.papel,
  })
  return NextResponse.json(atualizado)
})

export const DELETE = rota<Params>(async ({ params }) => {
  const c = await exigirContextoDoTenantNaApi(["DONO", "GERENTE"])
  return NextResponse.json(await anonimizarCliente(c.tenantId, c.userId, params.id))
})
