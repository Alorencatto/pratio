import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { esquemaConvitePiloto } from "@/lib/schemas/backoffice"
import { criarTenantConvidado } from "@/lib/services/plataforma/backoffice"
import { listarNegocios } from "@/lib/services/plataforma/negocios"
import { exigirSuperAdminNaApi } from "@/lib/tenant/guards"

/** RF-010 (#27): lista negócios da plataforma (somente superAdmin). */
export const GET = rota(async () => {
  await exigirSuperAdminNaApi()
  const dados = await listarNegocios()
  return NextResponse.json(dados)
})

/** RF-010 (#27): convida um produtor para o piloto com `AssinaturaSaas.status = CORTESIA`. */
export const POST = rota(async ({ corpo }) => {
  const ator = await exigirSuperAdminNaApi()
  const dados = esquemaConvitePiloto.parse(corpo)
  const resultado = await criarTenantConvidado(dados, ator.userId)
  return NextResponse.json(resultado, { status: 201 })
})
