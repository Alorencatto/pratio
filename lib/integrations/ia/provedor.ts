import type { z } from "zod";
import { ErroIA, type MetadadosUsoIA } from "@/lib/integrations/ia/contratos";

export interface RequisicaoEstruturadaIA<TSchema extends z.ZodTypeAny> {
  instrucaoSistema: string;
  entradaUsuario: string;
  schema: TSchema;
  timeoutMs?: number;
}

export interface ResultadoEstruturadoIA<T> {
  dados: T;
  uso: MetadadosUsoIA;
}

export interface ProvedorIA {
  readonly nome: string;
  gerarEstruturado<TSchema extends z.ZodTypeAny>(
    req: RequisicaoEstruturadaIA<TSchema>,
  ): Promise<ResultadoEstruturadoIA<z.infer<TSchema>>>;
}

const TIMEOUT_PADRAO_MS = 45000;
export const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";
export const MODELO_OPENROUTER_PADRAO = "google/gemma-4-26b-a4b-it:free";
export const MODELO_OPENROUTER_FALLBACK_VISAO = "google/gemma-4-31b-it:free";
export const TOKENROUTER_BASE_URL = "https://api.tokenrouter.com/v1";
export const TOKENROUTER_MODELO_PADRAO = "auto:balance";

export interface ConfiguracaoProvedorIA {
  provedor: string;
  apiKey: string;
  modelo: string;
  baseUrl: string;
  modelosFallback?: string[];
}

export interface ConfiguracaoIA extends ConfiguracaoProvedorIA {
  modelosFallback: string[];
  fallback: ConfiguracaoProvedorIA | null;
  timeoutMs: number;
}

function lerModelosFallback(valor: string | undefined): string[] {
  return (valor || "")
    .split(",")
    .map((modelo) => modelo.trim())
    .filter(Boolean);
}

export function obterConfiguracaoIA(opcoes?: {
  visao?: boolean;
}): ConfiguracaoIA {
  const provedor = process.env.IA_PROVIDER || "openrouter";
  const padraoOpenRouter = provedor === "openrouter";
  const modeloPadrao = padraoOpenRouter
    ? MODELO_OPENROUTER_PADRAO
    : "gpt-4o-mini";
  const modelo = opcoes?.visao
    ? process.env.IA_VISION_MODEL || process.env.IA_MODEL || modeloPadrao
    : process.env.IA_MODEL || modeloPadrao;
  const modelosFallbackConfigurados = padraoOpenRouter
    ? lerModelosFallback(
        opcoes?.visao
          ? process.env.IA_VISION_FALLBACK_MODELS || process.env.IA_FALLBACK_MODELS
          : process.env.IA_FALLBACK_MODELS,
      )
    : [];
  const modelosFallbackPadrao = [MODELO_OPENROUTER_FALLBACK_VISAO];
  const tokenRouterApiKey = process.env.TOKENROUTER_API_KEY || "";
  const tokenRouterModelo = opcoes?.visao
    ? process.env.TOKENROUTER_VISION_MODEL ||
      process.env.TOKENROUTER_MODEL ||
      TOKENROUTER_MODELO_PADRAO
    : process.env.TOKENROUTER_MODEL || TOKENROUTER_MODELO_PADRAO;

  return {
    provedor,
    apiKey:
      process.env.IA_API_KEY ||
      (padraoOpenRouter ? process.env.OPENROUTER_API_KEY || "" : ""),
    modelo,
    baseUrl: (
      process.env.IA_BASE_URL ||
      (padraoOpenRouter ? OPENROUTER_BASE_URL : "https://api.openai.com/v1")
    ).replace(/\/$/, ""),
    modelosFallback: (
      modelosFallbackConfigurados.length > 0
        ? modelosFallbackConfigurados
        : modelosFallbackPadrao
    ).filter((modeloFallback) => modeloFallback !== modelo),
    fallback:
      padraoOpenRouter && tokenRouterApiKey
        ? {
            provedor: "tokenrouter",
            apiKey: tokenRouterApiKey,
            modelo: tokenRouterModelo,
            baseUrl: (
              process.env.TOKENROUTER_BASE_URL || TOKENROUTER_BASE_URL
            ).replace(/\/$/, ""),
          }
        : null,
    timeoutMs: Number(process.env.IA_TIMEOUT_MS || TIMEOUT_PADRAO_MS),
  };
}

export function obterRoteamentoIA(
  configuracao: ConfiguracaoProvedorIA,
  opcoes?: { exigirParametros?: boolean; priorizarVelocidade?: boolean },
): Record<string, unknown> {
  if (configuracao.provedor !== "openrouter") return {};

  return {
    ...(configuracao.modelosFallback && configuracao.modelosFallback.length > 0
      ? { models: configuracao.modelosFallback }
      : {}),
    provider: {
      allow_fallbacks: true,
      // Notas: false evita fila longa em provedores free sem json_object nativo.
      require_parameters: opcoes?.exigirParametros ?? true,
      ...(opcoes?.priorizarVelocidade ? { sort: "throughput" as const } : {}),
    },
  };
}

export async function consultarChatComFallbackIA(params: {
  configuracao: ConfiguracaoIA;
  timeoutMs: number;
  criarCorpo: (configuracao: ConfiguracaoProvedorIA) => Record<string, unknown>;
}): Promise<{
  resposta: Response;
  configuracao: ConfiguracaoProvedorIA;
}> {
  const configuracoes = [
    params.configuracao,
    ...(params.configuracao.fallback ? [params.configuracao.fallback] : []),
  ];

  for (const [indice, configuracao] of configuracoes.entries()) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), params.timeoutMs);

    try {
      const resposta = await fetch(
        `${configuracao.baseUrl}/chat/completions`,
        {
          method: "POST",
          headers: obterHeadersIA(configuracao),
          body: JSON.stringify(params.criarCorpo(configuracao)),
          signal: controller.signal,
        },
      );

      const podeTentarFallback =
        resposta.status === 429 && indice < configuracoes.length - 1;
      if (podeTentarFallback) continue;

      if (!resposta.ok) {
        throw new ErroIA(
          "IA_INDISPONIVEL",
          `Provedor ${configuracao.provedor} respondeu com status ${resposta.status}.`,
        );
      }

      return { resposta, configuracao };
    } catch (erro) {
      if (erro instanceof ErroIA) throw erro;
      if (erro instanceof Error && erro.name === "AbortError") {
        const haProximo = indice < configuracoes.length - 1;
        if (haProximo) continue;
        throw new ErroIA(
          "IA_TIMEOUT",
          "Tempo limite excedido ao consultar o provedor de IA.",
        );
      }
      throw new ErroIA(
        "IA_INDISPONIVEL",
        `Falha de comunicação com o provedor ${configuracao.provedor}.`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  throw new ErroIA("IA_INDISPONIVEL", "Nenhum provedor de IA disponível.");
}

export function obterHeadersIA(
  configuracao: ConfiguracaoProvedorIA,
): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${configuracao.apiKey}`,
  };

  if (configuracao.provedor === "openrouter") {
    const referer = process.env.OPENROUTER_HTTP_REFERER;
    const titulo = process.env.OPENROUTER_X_TITLE;
    if (referer) headers["HTTP-Referer"] = referer;
    if (titulo) headers["X-Title"] = titulo;
  }

  return headers;
}

/**
 * Adapter HTTP compatível com APIs de Chat Completions (ex.: OpenAI).
 * Configurado exclusivamente via variáveis de ambiente.
 */
export class ProvedorIACompativelOpenAI implements ProvedorIA {
  private readonly configuracao = obterConfiguracaoIA();
  readonly nome = this.configuracao.provedor;

  async gerarEstruturado<TSchema extends z.ZodTypeAny>(
    req: RequisicaoEstruturadaIA<TSchema>,
  ): Promise<ResultadoEstruturadoIA<z.infer<TSchema>>> {
    if (!this.configuracao.apiKey) {
      throw new ErroIA(
        "IA_INDISPONIVEL",
        "Provedor de IA não configurado neste ambiente.",
      );
    }

    const timeoutMs = req.timeoutMs ?? this.configuracao.timeoutMs;
    const inicio = Date.now();

    try {
      const { resposta, configuracao } = await consultarChatComFallbackIA({
        configuracao: this.configuracao,
        timeoutMs,
        criarCorpo: (config) => ({
          model: config.modelo,
          ...obterRoteamentoIA(config),
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: req.instrucaoSistema },
            { role: "user", content: req.entradaUsuario },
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
        throw new ErroIA(
          "IA_RESPOSTA_INVALIDA",
          "Resposta vazia do provedor de IA.",
        );
      }

      let jsonBruto: unknown;
      try {
        jsonBruto = JSON.parse(conteudo);
      } catch {
        throw new ErroIA(
          "IA_RESPOSTA_INVALIDA",
          "Resposta do provedor de IA não é JSON válido.",
        );
      }

      const validado = req.schema.safeParse(jsonBruto);
      if (!validado.success) {
        throw new ErroIA(
          "IA_RESPOSTA_INVALIDA",
          "Resposta do provedor de IA não atende ao contrato esperado.",
        );
      }

      const tokensEntrada = corpo.usage?.prompt_tokens ?? 0;
      const tokensSaida = corpo.usage?.completion_tokens ?? 0;

      return {
        dados: validado.data,
        uso: {
          provedor: configuracao.provedor,
          modelo: corpo.model || configuracao.modelo,
          tokensEntrada,
          tokensSaida,
          // Estimativa conservadora em centavos de real (R$) caso o provedor não informe
          custoCentavos: Math.ceil((tokensEntrada + tokensSaida) * 0.001),
          latenciaMs: Date.now() - inicio,
        },
      };
    } catch (erro) {
      if (erro instanceof ErroIA) throw erro;
      if (erro instanceof Error && erro.name === "AbortError") {
        throw new ErroIA(
          "IA_TIMEOUT",
          "Tempo limite excedido ao consultar o provedor de IA.",
        );
      }
      throw new ErroIA(
        "IA_INDISPONIVEL",
        "Falha de comunicação com o provedor de IA.",
      );
    }
  }
}

export function criarProvedorIA(): ProvedorIA {
  return new ProvedorIACompativelOpenAI();
}
