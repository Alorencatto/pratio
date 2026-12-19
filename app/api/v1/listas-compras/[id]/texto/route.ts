import { NextResponse } from "next/server"

import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaAgrupamentoExportacao } from "@/lib/schemas/lista-compras"
import { gerarTextoDaLista } from "@/lib/services/lista-compras-exportacao"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

/** RF-508: texto pronto para copiar ou WhatsApp, do snapshot e sem custo para Cozinha (D50). Sem envio automático. */
export const GET = rota<Params>(async ({ request, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const { agrupar } = esquemaAgrupamentoExportacao.parse(Object.fromEntries(new URL(request.url).searchParams))
  const resposta = NextResponse.json(await gerarTextoDaLista(contexto.tenantId, contexto.papel, params.id, agrupar))
  resposta.headers.set("Cache-Control", "private, no-store")
  return resposta
})
