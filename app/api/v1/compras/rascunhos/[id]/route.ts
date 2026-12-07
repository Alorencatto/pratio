import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { obterRascunhoDeCompra } from "@/lib/services/rascunhos-compra"
import { exigirCompraNaApi } from "@/lib/tenant/guard-estoque"

/** Carrega rascunho de compra para revisão no painel (#178). */
export const GET = rota(async ({ params }) => {
  const contexto = await exigirCompraNaApi()
  const rascunho = await obterRascunhoDeCompra(contexto.tenantId, params.id)
  return NextResponse.json({ rascunho })
})
