import type { ConfiguracaoOpenRouterFree, VariaveisAmbienteIA } from "./openrouter-free"
import type { ProvedorIaMercado } from "./uso-openrouter"

export const AI_GATEWAY_BASE_URL_PADRAO = "https://ai-gateway.vercel.sh/v1"
export const AI_GATEWAY_MODELO_PADRAO = "google/gemini-2.5-flash-lite"
export const AI_GATEWAY_MODELO_FALLBACK = "google/gemma-4-26b-a4b-it"
const TIMEOUT_PADRAO_MS = 45_000

export type ConfiguracaoIaMercado = ConfiguracaoOpenRouterFree & {
  provedor: ProvedorIaMercado
}

export function ambienteIaGateway(env: VariaveisAmbienteIA = process.env): VariaveisAmbienteIA {
  return { ...env, IA_MERCADO_PROVEDOR: "gateway" }
}

export function usaGatewayIaMercado(env: VariaveisAmbienteIA = process.env): boolean {
  return (env.IA_MERCADO_PROVEDOR || "").trim().toLowerCase() === "gateway"
}

export function rotuloProvedorIaMercado(provedor: ProvedorIaMercado): string {
  return provedor === "vercel-ai-gateway" ? "Vercel AI Gateway" : "OpenRouter free"
}

export function modeloPermitidoIaMercado(modelo: string, provedor: ProvedorIaMercado): boolean {
  if (provedor === "vercel-ai-gateway") return modelo.trim().includes("/")
  const normalizado = modelo.trim().toLowerCase()
  return normalizado === "openrouter/free" || normalizado.endsWith(":free")
}

function timeoutIaMercado(env: VariaveisAmbienteIA): number {
  const timeoutLido = Number(env.IA_TIMEOUT_MS || TIMEOUT_PADRAO_MS)
  return Number.isFinite(timeoutLido)
    ? Math.min(Math.max(timeoutLido, 1_000), 90_000)
    : TIMEOUT_PADRAO_MS
}

function modeloGatewayValido(modelo: string): boolean {
  return modelo.includes("/")
}

/** Configuração do Vercel AI Gateway para a CLI `--gateway`. Host travado em ai-gateway.vercel.sh. */
export function obterConfiguracaoGateway(env: VariaveisAmbienteIA = process.env): ConfiguracaoIaMercado {
  const apiKey = env.AI_GATEWAY_API_KEY || env.VERCEL_OIDC_TOKEN || ""
  const baseUrl = (env.AI_GATEWAY_BASE_URL || AI_GATEWAY_BASE_URL_PADRAO).replace(/\/+$/, "")
  let urlBase: URL
  try {
    urlBase = new URL(baseUrl)
  } catch {
    throw new Error("AI_GATEWAY_BASE_URL inválida para a assistência de mercado.")
  }
  if (urlBase.protocol !== "https:" || urlBase.hostname.toLowerCase() !== "ai-gateway.vercel.sh") {
    throw new Error("A assistência de mercado no Gateway só aceita https://ai-gateway.vercel.sh.")
  }
  const principal = (env.AI_GATEWAY_MODEL || AI_GATEWAY_MODELO_PADRAO).trim()
  if (!modeloGatewayValido(principal)) {
    throw new Error("AI_GATEWAY_MODEL deve ser um ID provider/model do Vercel AI Gateway.")
  }
  const fallbacks = (env.AI_GATEWAY_FALLBACK_MODELS || AI_GATEWAY_MODELO_FALLBACK)
    .split(",")
    .map((modelo) => modelo.trim())
    .filter(modeloGatewayValido)
  return {
    provedor: "vercel-ai-gateway",
    apiKey,
    baseUrl,
    modelos: [...new Set([principal, ...fallbacks])],
    timeoutMs: timeoutIaMercado(env),
  }
}

export function mensagemIaMercadoNaoConfigurada(provedor: ProvedorIaMercado): string {
  if (provedor === "vercel-ai-gateway") {
    return "Vercel AI Gateway não configurado: defina AI_GATEWAY_API_KEY (ou VERCEL_OIDC_TOKEN) no ambiente."
  }
  return "OpenRouter gratuito não configurado: defina OPENROUTER_API_KEY (ou IA_API_KEY) no ambiente."
}

export function exigirChaveIaGateway(env: VariaveisAmbienteIA = process.env): void {
  const configuracao = obterConfiguracaoGateway(env)
  if (!configuracao.apiKey) {
    throw new Error(mensagemIaMercadoNaoConfigurada("vercel-ai-gateway"))
  }
}
