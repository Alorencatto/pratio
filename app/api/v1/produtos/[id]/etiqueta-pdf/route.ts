import { exigirEstoqueNaApi } from "@/lib/tenant/guard-estoque"
import { MENSAGEM_QUANTIDADE_ETIQUETAS, quantidadeDeEtiquetas } from "@/lib/domain/quantidade-etiquetas"
import { ErroDeNegocio } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { formatoPadraoDaEtiqueta, gerarEtiquetaPdf, type FormatoEtiqueta } from "@/lib/services/rotulagem-etiqueta"
import { negocioTemLogo } from "@/lib/storage/logos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { exigirNutricaoNaApi } from "@/lib/tenant/guard-nutricao"

interface Params extends Record<string, string> { id: string }

function lerFormato(valor: string | null, temLogo: boolean): FormatoEtiqueta {
  if (valor === "termica" || valor === "colorida" || valor === "pb") return valor
  return formatoPadraoDaEtiqueta(temLogo)
}

export const GET = rota<Params>(async ({ params, request }) => {
  const contexto = await exigirNutricaoNaApi()
  const consulta = new URL(request.url).searchParams
  const quantidade = quantidadeDeEtiquetas(consulta.get("quantidade"))
  if (quantidade === null) throw new ErroDeNegocio(422, "QUANTIDADE_ETIQUETAS_INVALIDA", MENSAGEM_QUANTIDADE_ETIQUETAS)
  const negocio = await prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({
    where: { id: contexto.tenantId },
    select: { logoChave: true, logoUrl: true },
  })
  const formato = lerFormato(consulta.get("formato"), negocioTemLogo(negocio.logoChave, negocio.logoUrl))
  const loteId = consulta.get("loteId")
  if (loteId !== null) await exigirEstoqueNaApi()
  const fabricacao = consulta.get("fabricacao") ?? undefined
  const { nomeDoArquivo, pdf } = await gerarEtiquetaPdf(
    contexto.tenantId,
    params.id,
    formato,
    quantidade,
    loteId ?? undefined,
    fabricacao,
  )
  const conteudo = pdf.buffer.slice(pdf.byteOffset, pdf.byteOffset + pdf.byteLength) as ArrayBuffer
  return new Response(conteudo, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${nomeDoArquivo}"`,
      "Cache-Control": "private, no-store",
    },
  })
})
