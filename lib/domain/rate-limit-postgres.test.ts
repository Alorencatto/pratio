import { describe, it, expect, beforeEach } from "vitest"
import { verificarRateLimit } from "./rate-limit-postgres"
import { prisma } from "@/lib/generated/prisma"

describe("verificarRateLimit", () => {
  beforeEach(async () => {
    await prisma.rateLimitJanela.deleteMany()
  })

  it("permite requisição dentro do limite", async () => {
    const resultado = await verificarRateLimit({
      chave: "test:ip:127.0.0.1",
      limite: 5,
      janelaSegundos: 60,
    })

    expect(resultado.permitido).toBe(true)
    expect(resultado.tentativas).toBe(1)
  })

  it("bloqueia quando excede o limite", async () => {
    const config = {
      chave: "test:login:user@example.com",
      limite: 3,
      janelaSegundos: 60,
    }

    // Faz 3 requisições (limite)
    await verificarRateLimit(config)
    await verificarRateLimit(config)
    const terceira = await verificarRateLimit(config)

    expect(terceira.permitido).toBe(true)
    expect(terceira.tentativas).toBe(3)

    // Quarta requisição deve ser bloqueada
    const quarta = await verificarRateLimit(config)
    expect(quarta.permitido).toBe(false)
    expect(quarta.tentativas).toBe(3)
    expect(quarta.resetaEm?.getTime()).toBeGreaterThan(Date.now())
  })

  it("reseta após a janela expirar", async () => {
    const config = {
      chave: "test:reset:key",
      limite: 2,
      janelaSegundos: 1, // 1 segundo
    }

    await verificarRateLimit(config)
    await verificarRateLimit(config)

    // Espera a janela expirar
    await new Promise((resolve) => setTimeout(resolve, 1100))

    const resultado = await verificarRateLimit(config)
    expect(resultado.permitido).toBe(true)
    expect(resultado.tentativas).toBe(1)
  })

  it("limpa registros antigos automaticamente", async () => {
    const config = {
      chave: "test:cleanup:key",
      limite: 10,
      janelaSegundos: 1,
    }

    await verificarRateLimit(config)
    await new Promise((resolve) => setTimeout(resolve, 1100))
    await verificarRateLimit(config)

    const count = await prisma.rateLimitJanela.count({
      where: { chave: config.chave },
    })

    // Deve ter apenas 1 registro (o antigo foi limpo)
    expect(count).toBe(1)
  })

  it("chaves diferentes não interferem", async () => {
    await verificarRateLimit({
      chave: "test:user:alice",
      limite: 1,
      janelaSegundos: 60,
    })

    const resultado = await verificarRateLimit({
      chave: "test:user:bob",
      limite: 1,
      janelaSegundos: 60,
    })

    expect(resultado.permitido).toBe(true)
  })
})
