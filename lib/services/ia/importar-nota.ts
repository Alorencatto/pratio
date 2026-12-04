import {
  extrairJsonDaResposta,
  normalizarPropostaDaNota,
} from "@/lib/domain/normalizar-proposta-da-nota"
import {
  ErroIA,
  RespostaNotaIASchema,
  type MetadadosUsoIA,
  type RespostaNotaIA,
} from "@/lib/integrations/ia/contratos"
import { prepararImagemParaVisao } from "@/lib/integrations/ia/imagem-para-visao"
import {
  consultarChatComFallbackIA,
  obterConfiguracaoIA,
  obterRoteamentoIA,
} from "@/lib/integrations/ia/provedor"
import { TIPOS_IMAGEM_PERMITIDOS, TAMANHO_MAXIMO_IMAGEM_BYTES } from "@/lib/integrations/ia/ocr"
import { exigirLimiteMensalIA, registrarUsoIA } from "@/lib/services/ia/uso-e-limites"

/** Modelos :free + visão: imagem comprimida + até 2 min. */
const TIMEOUT_NOTA_MS = 120_000
const MENSAGEM_TIMEOUT =
  "A leitura da nota demorou demais. Tente uma foto mais próxima e nítida, ou aguarde e tente de novo."

export async function extrairItensDaNota(params: {
  tenantId: string
  usuarioId: string
  arquivo: Blob
  mimeType: string
  nomeArquivo?: string
}): Promise<RespostaNotaIA> {
  await exigirLimiteMensalIA(params.tenantId)

  if (!TIPOS_IMAGEM_PERMITIDOS.has(params.mimeType)) {
    throw new ErroIA(
      "IA_GUARDRAIL",
      "Formato de imagem não suportado. Envie JPEG, PNG ou WebP.",
    )
  }
  if (params.arquivo.size <= 0 || params.arquivo.size > TAMANHO_MAXIMO_IMAGEM_BYTES) {
    throw new ErroIA("IA_GUARDRAIL", "Imagem fora do limite permitido (máximo 5 MB).")
  }

  const configuracao = obterConfiguracaoIA({ visao: true })
  if (!configuracao.apiKey) {
    throw new ErroIA(
      "IA_INDISPONIVEL",
      "Serviço de IA não configurado neste ambiente.",
    )
  }

  const inicio = Date.now()
  const original = Buffer.from(await params.arquivo.arrayBuffer())
  const preparada = await prepararImagemParaVisao(original)
  const dataUrl = `data:${preparada.mimeType};base64,${preparada.buffer.toString("base64")}`

  try {
    const { resposta, configuracao: usada } = await consultarChatComFallbackIA({
      configuracao,
      timeoutMs: TIMEOUT_NOTA_MS,
      criarCorpo: (config) => ({
        model: config.modelo,
        ...obterRoteamentoIA(config, {
          exigirParametros: false,
          priorizarVelocidade: true,
        }),
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: [
              "Extraia os itens de uma nota fiscal ou cupom de supermercado. Responda só JSON válido, sem markdown.",
              'Formato exato: {"estabelecimento":string|null,"data":"AAAA-MM-DD"|null,"itens":[{"descricao":string,"quantidade":number|null,"unidade":"G"|"KG"|"ML"|"L"|"UN"|null,"precoTotalCentavos":number|null,"embalagemQuantidade":number|null,"embalagemUnidade":"G"|"KG"|"ML"|"L"|"UN"|null}]}.',
              "precoTotalCentavos: valor da linha em centavos (inteiro). Ex.: R$ 12,90 → 1290.",
              "unidade/embalagemUnidade: apenas G, KG, ML, L ou UN em maiúsculas.",
              "embalagemQuantidade/embalagemUnidade só se o tamanho da embalagem estiver explícito (ex.: 1 KG).",
              "Ignore CPF, CNPJ, cartão, endereço, fidelidade e qualquer dado pessoal.",
              "Campo ilegível ou ausente: null. Não invente itens. No máximo 50 itens.",
            ].join(" "),
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Extraia estabelecimento, data e itens desta nota de compra." },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
      }),
    })

    const corpo = (await resposta.json()) as {
      choices?: Array<{ message?: { content?: string } }>
      model?: string
      usage?: { prompt_tokens?: number; completion_tokens?: number }
    }
    const conteudo = corpo.choices?.[0]?.message?.content
    if (!conteudo) {
      throw new ErroIA("IA_RESPOSTA_INVALIDA", "Resposta vazia do provedor de visão.")
    }

    let bruto: unknown
    try {
      bruto = extrairJsonDaResposta(conteudo)
    } catch {
      throw new ErroIA(
        "IA_RESPOSTA_INVALIDA",
        "Não foi possível interpretar a leitura da nota. Tente uma foto mais nítida.",
      )
    }

    const proposta = normalizarPropostaDaNota(bruto)
    const validado = RespostaNotaIASchema.safeParse(proposta)
    if (!validado.success) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[importar-nota] contrato", validado.error.flatten(), proposta)
      }
      throw new ErroIA(
        "IA_RESPOSTA_INVALIDA",
        "A leitura da nota veio incompleta. Tente outra foto ou revise a iluminação.",
      )
    }
    if (validado.data.itens.length === 0) {
      throw new ErroIA(
        "IA_RESPOSTA_INVALIDA",
        "Não encontrei itens legíveis nesta foto. Tente outra imagem mais nítida.",
      )
    }

    const uso: MetadadosUsoIA = {
      provedor: usada.provedor,
      modelo: corpo.model || usada.modelo,
      tokensEntrada: corpo.usage?.prompt_tokens ?? 0,
      tokensSaida: corpo.usage?.completion_tokens ?? 0,
      custoCentavos: 0,
      latenciaMs: Date.now() - inicio,
    }

    await registrarUsoIA({
      tenantId: params.tenantId,
      usuarioId: params.usuarioId,
      funcionalidade: "IMPORTACAO_NOTA",
      uso,
    })

    return validado.data
  } catch (erro) {
    if (erro instanceof ErroIA) {
      if (erro.codigo === "IA_TIMEOUT") {
        throw new ErroIA("IA_TIMEOUT", MENSAGEM_TIMEOUT)
      }
      throw erro
    }
    if (erro instanceof Error && erro.name === "AbortError") {
      throw new ErroIA("IA_TIMEOUT", MENSAGEM_TIMEOUT)
    }
    throw new ErroIA("IA_INDISPONIVEL", "Falha de comunicação com o provedor de visão.")
  }
}
