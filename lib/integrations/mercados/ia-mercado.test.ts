import { describe, expect, it } from "vitest"

import {
  AI_GATEWAY_MODELO_FALLBACK,
  AI_GATEWAY_MODELO_PADRAO,
  ambienteIaGateway,
  exigirChaveIaGateway,
  obterConfiguracaoGateway,
} from "./ia-mercado"
import { obterConfiguracaoClienteIaMercado } from "./openrouter-free"

describe("configuração da IA de mercado no Gateway", () => {
  it("usa Gemini Flash Lite e Gemma no Gateway quando a flag está ativa", () => {
    const configuracao = obterConfiguracaoGateway({ AI_GATEWAY_API_KEY: "gw-teste" })
    expect(configuracao).toMatchObject({
      provedor: "vercel-ai-gateway",
      apiKey: "gw-teste",
      baseUrl: "https://ai-gateway.vercel.sh/v1",
      modelos: [AI_GATEWAY_MODELO_PADRAO, AI_GATEWAY_MODELO_FALLBACK],
    })
  })

  it("aceita VERCEL_OIDC_TOKEN como alias da chave", () => {
    expect(obterConfiguracaoGateway({ VERCEL_OIDC_TOKEN: "oidc-teste" }).apiKey).toBe("oidc-teste")
  })

  it("recusa host que não seja o AI Gateway", () => {
    expect(() => obterConfiguracaoGateway({
      AI_GATEWAY_API_KEY: "gw-teste",
      AI_GATEWAY_BASE_URL: "https://openrouter.ai/api/v1",
    })).toThrow("ai-gateway.vercel.sh")
  })

  it("exige chave quando --gateway está ativo", () => {
    expect(() => exigirChaveIaGateway({})).toThrow("AI_GATEWAY_API_KEY")
  })

  it("mantém OpenRouter gratuito quando o ambiente não pede Gateway", () => {
    const configuracao = obterConfiguracaoClienteIaMercado({
      OPENROUTER_API_KEY: "sk-or-teste",
      AI_GATEWAY_API_KEY: "gw-teste",
    })
    expect(configuracao.provedor).toBe("openrouter")
    expect(configuracao.baseUrl).toBe("https://openrouter.ai/api/v1")
  })

  it("troca o cliente para o Gateway só com IA_MERCADO_PROVEDOR=gateway", () => {
    const configuracao = obterConfiguracaoClienteIaMercado(ambienteIaGateway({
      OPENROUTER_API_KEY: "sk-or-teste",
      AI_GATEWAY_API_KEY: "gw-teste",
    }))
    expect(configuracao.provedor).toBe("vercel-ai-gateway")
    expect(configuracao.apiKey).toBe("gw-teste")
  })
})
