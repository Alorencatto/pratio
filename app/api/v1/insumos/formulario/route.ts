import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaFormularioInsumo } from "@/lib/schemas/formulario-insumo"
import { criarFormularioDeInsumo } from "@/lib/services/formulario-insumo"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

export const POST = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  const dados = esquemaFormularioInsumo.parse(corpo)
  return NextResponse.json(await criarFormularioDeInsumo(contexto.tenantId, contexto.userId, dados, { permiteNutricao: contexto.modulos.includes("NUTRICAO") }), { status: 201 })
})
