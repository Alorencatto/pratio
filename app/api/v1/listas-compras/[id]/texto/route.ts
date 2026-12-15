import { NextResponse } from "next/server"

import type { AgrupamentoDaLista } from "@/lib/domain/lista-compras-texto"
import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { gerarTextoDaLista } from "@/lib/services/lista-compras-exportacao"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

function agrupamentoDaConsulta(url: URL): AgrupamentoDaLista {
  return url.searchParams.get("agrupamento") === "fornecedor" ? "fornecedor" : "categoria"
}

/** RF-508 / #199: texto pronto para copiar ou WhatsApp, do snapshot e sem custo para Cozinha (D50). Sem envio automático. */
export const GET = rota<Params>(async ({ params, request }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const agrupamento = agrupamentoDaConsulta(new URL(request.url))
  const resposta = NextResponse.json(
    await gerarTextoDaLista(contexto.tenantId, contexto.papel, params.id, agrupamento),
  )
  resposta.headers.set("Cache-Control", "private, no-store")
  return resposta
})
