import { rota } from "@/lib/http/rota"
import { gerarFichaDaSemana } from "@/lib/services/rotulagem-do-cardapio"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

export const GET = rota(async () => {
  const contexto = await exigirNutricaoNaApi()
  const { nomeDoArquivo, pdf } = await gerarFichaDaSemana(contexto.tenantId)
  const conteudo = pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer
  return new Response(conteudo, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${nomeDoArquivo}"`, "Cache-Control": "private, no-store" },
  })
})