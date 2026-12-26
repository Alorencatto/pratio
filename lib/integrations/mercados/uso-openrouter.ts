export type ProvedorIaMercado = "openrouter" | "vercel-ai-gateway"

export type UsoInformadoOpenRouter = {
  provedor: ProvedorIaMercado
  modelo: string
  tokensEntrada: number
  tokensSaida: number
  tokensTotal: number
  custoCentavos: number
  latenciaMs: number
}

export type AoConsumirUsoOpenRouter = (uso: UsoInformadoOpenRouter) => void | Promise<void>

/** Converte custo em USD informado pelo OpenRouter para centavos de real (câmbio conservador 5,5). */
export function custoOpenRouterEmCentavos(custoUsd: number | undefined): number {
  if (typeof custoUsd !== "number" || !Number.isFinite(custoUsd) || custoUsd <= 0) return 0
  return Math.ceil(custoUsd * 5.5 * 100 - 1e-9)
}

function inteiroNaoNegativo(valor: unknown): number | null {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 0 ? valor : null
}

function custoUsdInformado(valor: unknown): number | undefined {
  if (typeof valor === "number" && Number.isFinite(valor)) return valor
  if (typeof valor === "string" && valor.trim() && Number.isFinite(Number(valor))) return Number(valor)
  return undefined
}

/** Lê tokens e custo de um envelope OpenAI-compatível, inclusive quando o conteúdo da resposta é inválido. */
export function lerUsoInformadoOpenRouter(
  corpo: unknown,
  modeloPedido: string,
  latenciaMs: number,
  provedor: ProvedorIaMercado = "openrouter",
): UsoInformadoOpenRouter | null {
  if (!corpo || typeof corpo !== "object") return null
  const envelope = corpo as { model?: unknown; usage?: unknown; providerMetadata?: unknown }
  const usageBruto = envelope.usage && typeof envelope.usage === "object" ? envelope.usage as Record<string, unknown> : null
  const gateway = envelope.providerMetadata && typeof envelope.providerMetadata === "object"
    ? (envelope.providerMetadata as { gateway?: unknown }).gateway
    : undefined
  const gatewayMeta = gateway && typeof gateway === "object" ? gateway as Record<string, unknown> : null
  if (!usageBruto && !gatewayMeta) return null
  const usage = usageBruto ?? {}
  const entrada = inteiroNaoNegativo(usage.prompt_tokens)
  const saida = inteiroNaoNegativo(usage.completion_tokens)
  const totalInformado = inteiroNaoNegativo(usage.total_tokens)
  const custo = custoUsdInformado(usage.cost)
    ?? custoUsdInformado(usage.gateway_cost)
    ?? custoUsdInformado(usage.total_cost)
    ?? custoUsdInformado(gatewayMeta?.cost)
    ?? custoUsdInformado(gatewayMeta?.gateway_cost)
    ?? custoUsdInformado(gatewayMeta?.total_cost)
  if (entrada === null && saida === null && totalInformado === null && custo === undefined) return null
  const tokensEntrada = entrada ?? 0
  const tokensSaida = saida ?? 0
  const soma = tokensEntrada + tokensSaida
  return {
    provedor,
    modelo: typeof envelope.model === "string" && envelope.model.trim() ? envelope.model : modeloPedido,
    tokensEntrada,
    tokensSaida,
    tokensTotal: totalInformado !== null && totalInformado > soma ? totalInformado : soma,
    custoCentavos: custoOpenRouterEmCentavos(custo),
    latenciaMs,
  }
}

export function usoOpenRouterSemTokens(
  modelo: string,
  latenciaMs: number,
  provedor: ProvedorIaMercado = "openrouter",
): UsoInformadoOpenRouter {
  return {
    provedor,
    modelo,
    tokensEntrada: 0,
    tokensSaida: 0,
    tokensTotal: 0,
    custoCentavos: 0,
    latenciaMs,
  }
}
