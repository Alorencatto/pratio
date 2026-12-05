import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { esquemaCompraPorNota } from "@/lib/schemas/compra"
import { registrarCompraPorNota } from "@/lib/services/compras-por-nota"
import { exigirCompraNaApi } from "@/lib/tenant/guard-estoque"

/** RF-806: confirma a revisão da nota — cria insumos novos e registra a compra. */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirCompraNaApi()
  const dados = esquemaCompraPorNota.parse(corpo)
  const resultado = await registrarCompraPorNota(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json(resultado, { status: resultado.repetida ? 200 : 201 })
})
