import { ErroDeNegocio } from "@/lib/http/erros"
import { jsonAssistente, rotaAssistente } from "@/lib/http/rota-assistente"
import { esquemaItensLeituraCompra } from "@/lib/schemas/assistente"
import {
  lerCompraPorImagem,
  lerCompraPorItens,
} from "@/lib/services/assistente/compras-leitura"

/** RF-806 / #178: leitura de compra por foto (multipart) ou itens estruturados (JSON). */
export const POST = rotaAssistente(async ({ request, assistente }) => {
  const contentType = request.headers.get("content-type") ?? ""
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData()
    const arquivo = formData.get("imagem")
    if (!(arquivo instanceof Blob)) {
      return jsonAssistente(
        { error: "Envie uma imagem no campo 'imagem'.", code: "IMAGEM_AUSENTE" },
        400,
      )
    }
    const resultado = await lerCompraPorImagem(
      assistente,
      arquivo,
      arquivo.type,
      arquivo instanceof File ? arquivo.name : "nota.jpg",
    )
    return jsonAssistente(resultado)
  }

  const texto = await request.text()
  let corpo: unknown
  if (texto) {
    try {
      corpo = JSON.parse(texto)
    } catch {
      throw new ErroDeNegocio(400, "JSON_INVALIDO", "O corpo da requisição não é um JSON válido.")
    }
  }
  const dados = esquemaItensLeituraCompra.parse(corpo)
  const resultado = await lerCompraPorItens(assistente, {
    estabelecimento: dados.estabelecimento ?? null,
    data: dados.data ?? null,
    itens: dados.itens,
  })
  return jsonAssistente(resultado)
}, { corpo: "multipart" })
