import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { esquemaCompraPorNota } from "@/lib/schemas/compra"
import { registrarCompraPorNota } from "@/lib/services/compras-por-nota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { semPermissao } from "@/lib/http/erros"

/** RF-806: confirma a revisão da nota — cria insumos novos e registra a compra. */
export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  if (!contexto.modulos.includes("ESTOQUE")) throw semPermissao()
  const dados = esquemaCompraPorNota.parse(corpo)
  const resultado = await registrarCompraPorNota(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json(resultado, { status: resultado.repetida ? 200 : 201 })
})
