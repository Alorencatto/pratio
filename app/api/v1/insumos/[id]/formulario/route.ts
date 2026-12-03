import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaFormularioInsumo } from "@/lib/schemas/formulario-insumo"
import { atualizarFormularioDeInsumo } from "@/lib/services/formulario-insumo"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> { id: string }

export const PUT = rota<Params>(async ({ corpo, params }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  const dados = esquemaFormularioInsumo.parse(corpo)
  return NextResponse.json(await atualizarFormularioDeInsumo(contexto.tenantId, contexto.userId, params.id, dados, { permiteNutricao: contexto.modulos.includes("NUTRICAO") }))
})
