import { z, type ZodType } from "zod"

import {
  ErroOpenRouterFree,
  custoOpenRouterEmCentavos,
  extrairJsonDoTextoIA,
  modeloGratuitoOpenRouter,
  obterConfiguracaoOpenRouterFree,
  type ConfiguracaoOpenRouterFree,
  type VariaveisAmbienteIA,
} from "./openrouter-free"

const EnvelopeOpenRouterSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.string().nullable().optional() }).optional(),
      }),
    )
    .optional(),
  model: z.string().optional(),
  usage: z
    .object({
      cost: z.number().nonnegative().optional(),
    })
    .optional(),
})

export type ResultadoJsonOpenRouterFree<T> = {
  dados: T
  provedor: "openrouter"
  modelo: string
  custoCentavos: number
  latenciaMs: number
}

async function chamarModeloJsonFree<T>(params: {
  configuracao: ConfiguracaoOpenRouterFree
  modelo: string
  instrucaoSistema: string
  entradaUsuario: string
  schema: ZodType<T>
  fetchFn: typeof fetch
}): Promise<ResultadoJsonOpenRouterFree<T>> {
  const { configuracao, modelo, instrucaoSistema, entradaUsuario, schema, fetchFn } = params
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), configuracao.timeoutMs)
  const inicio = Date.now()
  const ehTimeout = (erro: unknown) =>
    controller.signal.aborted
    || (erro instanceof Error && (erro.name === "AbortError" || erro.name === "TimeoutError"))

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${configuracao.apiKey}`,
    }
    if (configuracao.httpReferer) headers["HTTP-Referer"] = configuracao.httpReferer
    if (configuracao.titulo) headers["X-Title"] = configuracao.titulo

    const respostaHttp = await fetchFn(`${configuracao.baseUrl}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: modelo,
        temperature: 0,
        messages: [
          { role: "system", content: instrucaoSistema },
          { role: "user", content: entradaUsuario },
        ],
        usage: { include: true },
      }),
      signal: controller.signal,
    })

    if (!respostaHttp.ok) {
      throw new ErroOpenRouterFree(`O OpenRouter free respondeu HTTP ${respostaHttp.status} em ${modelo}.`, true)
    }

    let corpoBruto: unknown
    try {
      corpoBruto = await respostaHttp.json()
    } catch (erro) {
      if (ehTimeout(erro)) throw new ErroOpenRouterFree(`Tempo limite excedido no OpenRouter free (${modelo}).`, true)
      throw new ErroOpenRouterFree("O OpenRouter free devolveu resposta HTTP sem JSON válido.", true)
    }

    const envelope = EnvelopeOpenRouterSchema.safeParse(corpoBruto)
    if (!envelope.success) {
      throw new ErroOpenRouterFree("O OpenRouter free devolveu envelope inesperado.", true)
    }
    const conteudo = envelope.data.choices?.[0]?.message?.content
    if (!conteudo) {
      throw new ErroOpenRouterFree(`O OpenRouter free devolveu resposta vazia em ${modelo}.`, true)
    }

    const validado = schema.safeParse(extrairJsonDoTextoIA(conteudo))
    if (!validado.success) {
      throw new ErroOpenRouterFree("A resposta do OpenRouter free não atende ao contrato JSON esperado.", true)
    }

    return {
      dados: validado.data,
      provedor: "openrouter",
      modelo: envelope.data.model || modelo,
      custoCentavos: custoOpenRouterEmCentavos(envelope.data.usage?.cost),
      latenciaMs: Date.now() - inicio,
    }
  } catch (erro) {
    if (erro instanceof ErroOpenRouterFree) throw erro
    if (ehTimeout(erro)) throw new ErroOpenRouterFree(`Tempo limite excedido no OpenRouter free (${modelo}).`, true)
    throw new ErroOpenRouterFree(
      `Falha de comunicação com o OpenRouter free (${modelo}): ${erro instanceof Error ? erro.message : "erro desconhecido"}.`,
      true,
    )
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Executa uma consulta JSON estruturada usando apenas modelos gratuitos (:free / openrouter/free).
 */
export async function consultarJsonOpenRouterFree<T>(
  entrada: {
    instrucaoSistema: string
    entradaUsuario: string
    schema: ZodType<T>
  },
  deps: {
    fetchFn?: typeof fetch
    env?: VariaveisAmbienteIA
  } = {},
): Promise<ResultadoJsonOpenRouterFree<T>> {
  const configuracao = obterConfiguracaoOpenRouterFree(deps.env)
  if (!configuracao.apiKey) {
    throw new ErroOpenRouterFree(
      "OpenRouter gratuito não configurado: defina OPENROUTER_API_KEY (ou IA_API_KEY) no ambiente.",
    )
  }
  const fetchFn = deps.fetchFn ?? fetch
  const falhas: string[] = []

  for (const modelo of configuracao.modelos) {
    if (!modeloGratuitoOpenRouter(modelo)) continue
    try {
      return await chamarModeloJsonFree({
        configuracao,
        modelo,
        instrucaoSistema: entrada.instrucaoSistema,
        entradaUsuario: entrada.entradaUsuario,
        schema: entrada.schema,
        fetchFn,
      })
    } catch (erro) {
      falhas.push(erro instanceof Error ? erro.message : "erro desconhecido")
    }
  }

  throw new ErroOpenRouterFree(`A IA gratuita do OpenRouter não respondeu. ${falhas.join(" ")}`.trim())
}
