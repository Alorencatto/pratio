import { z, type ZodType } from "zod"

import {
  mensagemIaMercadoNaoConfigurada,
  modeloPermitidoIaMercado,
  rotuloProvedorIaMercado,
  type ConfiguracaoIaMercado,
} from "./ia-mercado"
import { conteudoMensagemChatIA } from "./cliente-ia-mercado"
import {
  ErroOpenRouterFree,
  extrairJsonDoTextoIA,
  obterConfiguracaoClienteIaMercado,
  type VariaveisAmbienteIA,
} from "./openrouter-free"
import {
  lerUsoInformadoOpenRouter,
  usoOpenRouterSemTokens,
  type AoConsumirUsoOpenRouter,
  type UsoInformadoOpenRouter,
} from "./uso-openrouter"

const EnvelopeOpenRouterSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({ content: z.unknown().optional() }).optional(),
      }),
    )
    .optional(),
  model: z.string().optional(),
  usage: z
    .object({
      cost: z.union([z.number(), z.string()]).optional(),
      prompt_tokens: z.number().int().nonnegative().optional(),
      completion_tokens: z.number().int().nonnegative().optional(),
      total_tokens: z.number().int().nonnegative().optional(),
    })
    .passthrough()
    .optional(),
})

export type ResultadoJsonOpenRouterFree<T> = UsoInformadoOpenRouter & {
  dados: T
}

async function chamarModeloJsonFree<T>(params: {
  configuracao: ConfiguracaoIaMercado
  modelo: string
  instrucaoSistema: string
  entradaUsuario: string
  schema: ZodType<T>
  fetchFn: typeof fetch
  aoConsumirUso?: AoConsumirUsoOpenRouter
}): Promise<ResultadoJsonOpenRouterFree<T>> {
  const { configuracao, modelo, instrucaoSistema, entradaUsuario, schema, fetchFn, aoConsumirUso } = params
  const provedor = configuracao.provedor
  const rotulo = rotuloProvedorIaMercado(provedor)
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
        ...(provedor === "openrouter" ? { usage: { include: true } } : {}),
      }),
      signal: controller.signal,
    })

    let corpoBruto: unknown
    try {
      corpoBruto = await respostaHttp.json()
    } catch (erro) {
      if (!respostaHttp.ok) {
        throw new ErroOpenRouterFree(`O ${rotulo} respondeu HTTP ${respostaHttp.status} em ${modelo}.`, true)
      }
      if (ehTimeout(erro)) throw new ErroOpenRouterFree(`Tempo limite excedido no ${rotulo} (${modelo}).`, true)
      throw new ErroOpenRouterFree(`O ${rotulo} devolveu resposta HTTP sem JSON válido.`, true)
    }

    const uso = lerUsoInformadoOpenRouter(corpoBruto, modelo, Date.now() - inicio, provedor)
    if (uso) await aoConsumirUso?.(uso)

    if (!respostaHttp.ok) {
      throw new ErroOpenRouterFree(`O ${rotulo} respondeu HTTP ${respostaHttp.status} em ${modelo}.`, true)
    }

    const envelope = EnvelopeOpenRouterSchema.safeParse(corpoBruto)
    if (!envelope.success) {
      throw new ErroOpenRouterFree(`O ${rotulo} devolveu envelope inesperado.`, true)
    }
    const conteudo = conteudoMensagemChatIA(envelope.data.choices?.[0]?.message?.content)
    if (!conteudo) {
      throw new ErroOpenRouterFree(`O ${rotulo} devolveu resposta vazia em ${modelo}.`, true)
    }

    const validado = schema.safeParse(extrairJsonDoTextoIA(conteudo))
    if (!validado.success) {
      throw new ErroOpenRouterFree(`A resposta do ${rotulo} não atende ao contrato JSON esperado.`, true)
    }

    if (!uso) await aoConsumirUso?.(usoOpenRouterSemTokens(envelope.data.model || modelo, Date.now() - inicio, provedor))

    const usoFinal = uso ?? lerUsoInformadoOpenRouter(
      { model: envelope.data.model || modelo, usage: envelope.data.usage ?? {} },
      modelo,
      Date.now() - inicio,
      provedor,
    )
    return {
      dados: validado.data,
      provedor,
      modelo: usoFinal?.modelo ?? (envelope.data.model || modelo),
      tokensEntrada: usoFinal?.tokensEntrada ?? 0,
      tokensSaida: usoFinal?.tokensSaida ?? 0,
      tokensTotal: usoFinal?.tokensTotal ?? 0,
      custoCentavos: usoFinal?.custoCentavos ?? 0,
      latenciaMs: usoFinal?.latenciaMs ?? (Date.now() - inicio),
    }
  } catch (erro) {
    if (erro instanceof ErroOpenRouterFree) throw erro
    if (ehTimeout(erro)) throw new ErroOpenRouterFree(`Tempo limite excedido no ${rotulo} (${modelo}).`, true)
    throw new ErroOpenRouterFree(
      `Falha de comunicação com o ${rotulo} (${modelo}): ${erro instanceof Error ? erro.message : "erro desconhecido"}.`,
      true,
    )
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Consulta JSON estruturada. Padrão: modelos gratuitos do OpenRouter.
 * Com `--gateway`, usa o Vercel AI Gateway e os créditos da conta.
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
    aoConsumirUso?: AoConsumirUsoOpenRouter
  } = {},
): Promise<ResultadoJsonOpenRouterFree<T>> {
  const configuracao = obterConfiguracaoClienteIaMercado(deps.env)
  if (!configuracao.apiKey) {
    throw new ErroOpenRouterFree(mensagemIaMercadoNaoConfigurada(configuracao.provedor))
  }
  const fetchFn = deps.fetchFn ?? fetch
  const falhas: string[] = []
  const rotulo = rotuloProvedorIaMercado(configuracao.provedor)

  for (const modelo of configuracao.modelos) {
    if (!modeloPermitidoIaMercado(modelo, configuracao.provedor)) continue
    try {
      return await chamarModeloJsonFree({
        configuracao,
        modelo,
        instrucaoSistema: entrada.instrucaoSistema,
        entradaUsuario: entrada.entradaUsuario,
        schema: entrada.schema,
        fetchFn,
        aoConsumirUso: deps.aoConsumirUso,
      })
    } catch (erro) {
      falhas.push(erro instanceof Error ? erro.message : "erro desconhecido")
    }
  }

  throw new ErroOpenRouterFree(`A IA de mercado (${rotulo}) não respondeu. ${falhas.join(" ")}`.trim())
}
