import { rota } from "@/lib/http/rota"
import { gerarEtiquetaPdf } from "@/lib/services/rotulagem"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> { id: string }

export const GET = rota<Params>(async ({ params }) => {
  const contexto = await exigirNutricaoNaApi()
  const { nomeDoArquivo, pdf } = await gerarEtiquetaPdf(contexto.tenantId, params.id)
  const conteudo = pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer
  return new Response(conteudo, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nomeDoArquivo}"`,
      "Cache-Control": "private, no-store",
    },
  })
})
