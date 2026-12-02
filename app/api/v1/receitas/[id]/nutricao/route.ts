import { NextResponse } from "next/server"

import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { obterCalculoNutricional, recalcularReceitaNutricional } from "@/lib/services/nutricao"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> { id: string }
const CABECALHOS_PRIVADOS = { "Cache-Control": "private, no-store" }

export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirNutricaoNaApi()
  const calculo = await obterCalculoNutricional(contexto.tenantId, params.id, "receita")
  if (!calculo) throw naoEncontrado("Cálculo nutricional")
  return NextResponse.json(calculo, { headers: CABECALHOS_PRIVADOS })
})

export const POST = rota<Params>(async ({ params }) => {
  const contexto = await exigirNutricaoNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  return NextResponse.json(await recalcularReceitaNutricional(contexto.tenantId, params.id), { headers: CABECALHOS_PRIVADOS })
})
