import { NextResponse } from "next/server"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { obterPedidoAcompanhado } from "@/lib/services/vitrine-publica"

interface Params extends Record<string, string> { token: string }
export const GET = rota<Params>(async ({ params }) => {
  const pedido = await obterPedidoAcompanhado(params.token)
  if (!pedido) throw naoEncontrado("Pedido")
  return NextResponse.json(pedido)
})
