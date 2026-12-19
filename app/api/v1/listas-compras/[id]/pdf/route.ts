import { PAPEIS_DE_PRODUCAO } from "@/lib/domain/permissoes"
import { rota } from "@/lib/http/rota"
import { esquemaAgrupamentoExportacao } from "@/lib/schemas/lista-compras"
import { gerarPdfDaLista } from "@/lib/services/lista-compras-exportacao"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"

interface Params extends Record<string, string> {
  id: string
}

/** RF-508: PDF monocromático do snapshot da lista. Só autenticado; Cozinha recebe um PDF sem custo (D50). */
export const GET = rota<Params>(async ({ request, params }) => {
  const contexto = await exigirContextoDoTenantNaApi(PAPEIS_DE_PRODUCAO)
  const { agrupar } = esquemaAgrupamentoExportacao.parse(Object.fromEntries(new URL(request.url).searchParams))
  const { nomeDoArquivo, pdf } = await gerarPdfDaLista(contexto.tenantId, contexto.papel, params.id, agrupar)
  const conteudo = pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer
  return new Response(conteudo, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nomeDoArquivo}"`,
      "Cache-Control": "private, no-store",
    },
  })
})
