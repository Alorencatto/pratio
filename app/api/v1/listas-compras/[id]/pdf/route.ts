import type { AgrupamentoDaLista } from "@/lib/domain/lista-compras-texto"
import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { gerarPdfDaLista } from "@/lib/services/lista-compras-exportacao"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

function agrupamentoDaConsulta(url: URL): AgrupamentoDaLista {
  return url.searchParams.get("agrupamento") === "fornecedor" ? "fornecedor" : "categoria"
}

/** RF-508 / #199: PDF monocromático do snapshot da lista. Só autenticado; Cozinha recebe um PDF sem custo (D50). */
export const GET = rota<Params>(async ({ params, request }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const agrupamento = agrupamentoDaConsulta(new URL(request.url))
  const { nomeDoArquivo, pdf } = await gerarPdfDaLista(contexto.tenantId, contexto.papel, params.id, agrupamento)
  const conteudo = pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer
  return new Response(conteudo, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nomeDoArquivo}"`,
      "Cache-Control": "private, no-store",
    },
  })
})
