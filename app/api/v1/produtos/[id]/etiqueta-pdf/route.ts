import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"
import { MENSAGEM_QUANTIDADE_ETIQUETAS, quantidadeDeEtiquetas } from "@/lib/domain/quantidade-etiquetas"
import { ErroDeNegocio } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { gerarEtiquetaPdf } from "@/lib/services/rotulagem"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> { id: string }

export const GET = rota<Params>(async ({ params, request }) => {
  const contexto = await exigirNutricaoNaApi()
  const consulta = new URL(request.url).searchParams
  const quantidade = quantidadeDeEtiquetas(consulta.get("quantidade"))
  if (quantidade === null) throw new ErroDeNegocio(422, "QUANTIDADE_ETIQUETAS_INVALIDA", MENSAGEM_QUANTIDADE_ETIQUETAS)
  const pedido = consulta.get("formato")
  const formato = pedido === "colorida" || pedido === "termica" ? pedido : undefined
  const loteId = consulta.get("loteId")
  if (loteId !== null) await exigirEstoqueNaApi()
  const { nomeDoArquivo, pdf, avisoLogo } = await gerarEtiquetaPdf(contexto.tenantId, params.id, formato, quantidade, loteId ?? undefined, consulta.get("fabricacao") ?? undefined)
  const conteudo = pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer
  return new Response(conteudo, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nomeDoArquivo}"`,
      ...(avisoLogo ? { "X-Pratio-Aviso-Logo": "indisponivel" } : {}),
      "Cache-Control": "private, no-store",
    },
  })
})
