import { NextResponse } from "next/server"
import { rota } from "@/lib/http/rota"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { ErroIA } from "@/lib/integrations/ia/contratos"
import { extrairItensDaNota } from "@/lib/services/ia/importar-nota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { semPermissao } from "@/lib/http/erros"

/** RF-806: leitura assistida de nota de compra por foto (proposta editável). */
export const POST = rota(async ({ request }) => {
  const contexto = await exigirContextoDoTenantNaApi([...PAPEIS_QUE_EDITAM_CATALOGO])
  if (!contexto.modulos.includes("ESTOQUE")) throw semPermissao()

  const formData = await request.formData()
  const arquivo = formData.get("imagem")

  if (!(arquivo instanceof Blob)) {
    return NextResponse.json(
      { erro: "Envie uma imagem no campo 'imagem'." },
      { status: 400 },
    )
  }

  try {
    const proposta = await extrairItensDaNota({
      tenantId: contexto.tenantId,
      usuarioId: contexto.userId,
      arquivo,
      mimeType: arquivo.type,
      nomeArquivo: arquivo instanceof File ? arquivo.name : "nota.jpg",
    })
    return NextResponse.json({ proposta })
  } catch (erro) {
    if (erro instanceof ErroIA) {
      const status =
        erro.codigo === "IA_LIMITE_ATINGIDO"
          ? 429
          : erro.codigo === "IA_GUARDRAIL" || erro.codigo === "IA_RESPOSTA_INVALIDA"
            ? 422
            : erro.codigo === "IA_TIMEOUT"
              ? 504
              : 503
      return NextResponse.json(
        { erro: erro.message, codigo: erro.codigo },
        { status },
      )
    }
    throw erro
  }
}, { corpo: "multipart" })
