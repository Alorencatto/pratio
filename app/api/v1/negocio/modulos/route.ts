import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaModulos } from "@/lib/schemas/negocio"
import { atualizarModulosDoNegocio } from "@/lib/services/configuracao-do-negocio"

/** RF-004: liga e desliga módulos opcionais. Só o Dono altera. */
export const PUT = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  const dados = esquemaModulos.parse(corpo)
  await atualizarModulosDoNegocio(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json({ ok: true })
})
