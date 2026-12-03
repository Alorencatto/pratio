import {
  ErroIA,
  RespostaOCRIASchema,
  type MetadadosUsoIA,
  type RespostaOCRIA,
} from "@/lib/integrations/ia/contratos";
import {
  consultarChatComFallbackIA,
  obterConfiguracaoIA,
  obterRoteamentoIA,
} from "@/lib/integrations/ia/provedor";

export const TIPOS_IMAGEM_PERMITIDOS = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const TAMANHO_MAXIMO_IMAGEM_BYTES = 5 * 1024 * 1024; // 5 MB
const TIMEOUT_OCR_PADRAO_MS = 45000;

export interface ResultadoOCR {
  dados: RespostaOCRIA;
  uso: MetadadosUsoIA;
}

export async function consultarServicoOCR(params: {
  tenantId: string;
  arquivo: Blob;
  mimeType: string;
  nomeArquivo?: string;
}): Promise<ResultadoOCR> {
  if (!TIPOS_IMAGEM_PERMITIDOS.has(params.mimeType)) {
    throw new ErroIA(
      "IA_GUARDRAIL",
      "Formato de imagem não suportado. Envie JPEG, PNG ou WebP.",
    );
  }

  if (params.arquivo.size <= 0 || params.arquivo.size > TAMANHO_MAXIMO_IMAGEM_BYTES) {
    throw new ErroIA(
      "IA_GUARDRAIL",
      "Imagem fora do limite permitido (máximo 5 MB).",
    );
  }

  const url = process.env.OCR_SERVICE_URL?.replace(/\/$/, "");
  const token = process.env.OCR_SERVICE_TOKEN || "";

  if (!url || !token) {
    return consultarOCRViaVisaoIA(params);
  }

  const inicio = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_OCR_PADRAO_MS);

  try {
    const formData = new FormData();
    formData.append("imagem", params.arquivo, params.nomeArquivo || "rotulo.jpg");
    formData.append("tenantId", params.tenantId);

    const resposta = await fetch(`${url}/v1/ocr/rotulo`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Tenant-Id": params.tenantId,
      },
      body: formData,
      signal: controller.signal,
    });

    if (!resposta.ok) {
      throw new ErroIA(
        "IA_INDISPONIVEL",
        `Serviço de OCR respondeu com status ${resposta.status}.`,
      );
    }

    const bruto = await resposta.json();
    const validado = RespostaOCRIASchema.safeParse(bruto);
    if (!validado.success) {
      throw new ErroIA(
        "IA_RESPOSTA_INVALIDA",
        "Resposta do serviço de OCR não atende ao contrato nutricional.",
      );
    }

    return {
      dados: validado.data,
      uso: {
        provedor: "ocr-nucleo",
        modelo: "ocr-rotulo-v1",
        tokensEntrada: 0,
        tokensSaida: 0,
        custoCentavos: 1,
        latenciaMs: Date.now() - inicio,
      },
    };
  } catch (erro) {
    if (erro instanceof ErroIA) throw erro;
    if (erro instanceof Error && erro.name === "AbortError") {
      throw new ErroIA(
        "IA_TIMEOUT",
        "Tempo limite excedido ao processar o rótulo nutricional.",
      );
    }
    throw new ErroIA(
      "IA_INDISPONIVEL",
      "Falha de comunicação com o serviço de OCR.",
    );
  } finally {
    clearTimeout(timer);
  }
}

async function consultarOCRViaVisaoIA(params: {
  arquivo: Blob;
  mimeType: string;
}): Promise<ResultadoOCR> {
  const configuracao = obterConfiguracaoIA({ visao: true });
  if (!configuracao.apiKey) {
    throw new ErroIA(
      "IA_INDISPONIVEL",
      "Serviço de OCR e IA não configurados neste ambiente.",
    );
  }

  const inicio = Date.now();

  try {
    const buffer = Buffer.from(await params.arquivo.arrayBuffer());
    const dataUrl = `data:${params.mimeType};base64,${buffer.toString("base64")}`;

    const { resposta, configuracao: configuracaoUsada } =
      await consultarChatComFallbackIA({
        configuracao,
        timeoutMs: TIMEOUT_OCR_PADRAO_MS,
        criarCorpo: (config) => ({
          model: config.modelo,
          ...obterRoteamentoIA(config),
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content: [
                "Extraia a tabela nutricional da imagem para JSON no formato:",
                "{ por100g: { porcaoQuantidade, porcaoUnidade, energiaKcal, carboidratosG, acucaresTotaisG, acucaresAdicionadosG, proteinasG, gordurasTotaisG, gordurasSaturadasG, gordurasTransG, fibraAlimentarG, sodioMg }, porPorcao: null, confiancaPorCampo: {}, avisoEstimativa: true }.",
                "Regra obrigatória: se um campo não estiver visível ou legível, retorne null (nunca 0).",
              ].join(" "),
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: "Extraia os valores nutricionais por 100g/100ml deste rótulo.",
                },
                { type: "image_url", image_url: { url: dataUrl } },
              ],
            },
          ],
        }),
      });

    const corpo = (await resposta.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      model?: string;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const conteudo = corpo.choices?.[0]?.message?.content;
    if (!conteudo) {
      throw new ErroIA("IA_RESPOSTA_INVALIDA", "Resposta vazia do provedor de visão.");
    }

    const validado = RespostaOCRIASchema.safeParse(JSON.parse(conteudo));
    if (!validado.success) {
      throw new ErroIA("IA_RESPOSTA_INVALIDA", "Resposta de visão fora do contrato nutricional.");
    }

    return {
      dados: validado.data,
      uso: {
        provedor: configuracaoUsada.provedor,
        modelo: corpo.model || configuracaoUsada.modelo,
        tokensEntrada: corpo.usage?.prompt_tokens ?? 0,
        tokensSaida: corpo.usage?.completion_tokens ?? 0,
        custoCentavos: 0,
        latenciaMs: Date.now() - inicio,
      },
    };
  } catch (erro) {
    if (erro instanceof ErroIA) throw erro;
    if (erro instanceof Error && erro.name === "AbortError") {
      throw new ErroIA("IA_TIMEOUT", "Tempo limite excedido ao processar o rótulo.");
    }
    throw new ErroIA("IA_INDISPONIVEL", "Falha de comunicação com o provedor de visão.");
  }
}
