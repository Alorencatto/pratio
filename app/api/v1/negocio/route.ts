import { NextResponse } from "next/server"

import { rota } from "@/lib/http/rota"
import { naoEncontrado } from "@/lib/http/erros"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { esquemaConfiguracaoDoNegocio } from "@/lib/schemas/negocio"
import { atualizarConfiguracaoDoNegocio, obterConfiguracaoDoNegocio } from "@/lib/services/configuracao-do-negocio"

/** RF-005: leitura da configuração do negócio da sessão (qualquer membro). */
export const GET = rota(async () => {
  const contexto = await exigirContextoDoTenantNaApi()
  const negocio = await obterConfiguracaoDoNegocio(contexto.tenantId)
  if (!negocio) throw naoEncontrado("Negócio")
  return NextResponse.json(negocio)
})

/** RF-005: alteração da configuração. Só o Dono altera (seção 8.4). `tenantId` vem da sessão. */
export const PUT = rota(async ({ corpo }) => {
  const contexto = await exigirContextoDoTenantNaApi(["DONO"])
  const dados = esquemaConfiguracaoDoNegocio.parse(corpo)
  await atualizarConfiguracaoDoNegocio(contexto.tenantId, contexto.userId, dados)
  return NextResponse.json({ ok: true })
})
