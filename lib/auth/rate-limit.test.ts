import { beforeEach, describe, expect, it, vi } from "vitest"

import { reiniciarEnvParaTestes } from "@/lib/config/env"

import { limitar, reiniciarLimitesParaTestes } from "./rate-limit"

describe("rate limit", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgresql://x")
    vi.stubEnv("JWT_SECRET", "x".repeat(40))
    vi.stubEnv("JWT_REFRESH_SECRET", "y".repeat(40))
    vi.stubEnv("APP_URL", "http://localhost:3000")
    vi.stubEnv("RATE_LIMIT_MULTIPLICADOR", "1")
    reiniciarEnvParaTestes()
    reiniciarLimitesParaTestes()
  })

  const regra = { max: 3, janelaMs: 1000 }

  it("bloqueia depois do máximo e informa quando tentar de novo", () => {
    expect(limitar("k", regra, 0)).toEqual({ ok: true })
    expect(limitar("k", regra, 100)).toEqual({ ok: true })
    expect(limitar("k", regra, 200)).toEqual({ ok: true })
    expect(limitar("k", regra, 300)).toEqual({ ok: false, retryAfterSegundos: 1 })
  })

  it("libera quando a janela passa e isola chaves diferentes", () => {
    for (let i = 0; i < 3; i++) limitar("k", regra, i)
    expect(limitar("outra", regra, 10)).toEqual({ ok: true })
    expect(limitar("k", regra, 1500)).toEqual({ ok: true })
  })

  it("o multiplicador de testes E2E amplia o limite", () => {
    vi.stubEnv("RATE_LIMIT_MULTIPLICADOR", "10")
    reiniciarEnvParaTestes()
    for (let i = 0; i < 30; i++) expect(limitar("k", regra, i)).toEqual({ ok: true })
    expect(limitar("k", regra, 31).ok).toBe(false)
  })
})
