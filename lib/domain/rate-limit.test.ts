import { describe, it, expect } from "vitest"
import { calcularRateLimit, type TentativaRateLimit } from "./rate-limit"

describe("calcularRateLimit (lógica pura)", () => {
  it("permite requisição quando não há tentativas", () => {
    const resultado = calcularRateLimit(
      { chave: "test:123", limite: 3, janelaSegundos: 60 },
      [],
      new Date("2024-01-01T12:00:00Z"),
    )

    expect(resultado.permitido).toBe(true)
    expect(resultado.tentativas).toBe(1)
  })

  it("permite requisição dentro do limite", () => {
    const agora = new Date("2024-01-01T12:00:00Z")
    const tentativas: TentativaRateLimit[] = [
      { createdAt: new Date("2024-01-01T11:59:30Z") },
      { createdAt: new Date("2024-01-01T11:59:45Z") },
    ]

    const resultado = calcularRateLimit(
      { chave: "test:123", limite: 3, janelaSegundos: 60 },
      tentativas,
      agora,
    )

    expect(resultado.permitido).toBe(true)
    expect(resultado.tentativas).toBe(3)
  })

  it("bloqueia quando atinge o limite", () => {
    const agora = new Date("2024-01-01T12:00:00Z")
    const tentativas: TentativaRateLimit[] = [
      { createdAt: new Date("2024-01-01T11:59:20Z") },
      { createdAt: new Date("2024-01-01T11:59:40Z") },
      { createdAt: new Date("2024-01-01T11:59:50Z") },
    ]

    const resultado = calcularRateLimit(
      { chave: "test:123", limite: 3, janelaSegundos: 60 },
      tentativas,
      agora,
    )

    expect(resultado.permitido).toBe(false)
    expect(resultado.tentativas).toBe(3)
    expect(resultado.resetaEm?.getTime()).toBeGreaterThan(agora.getTime())
  })

  it("ignora tentativas fora da janela", () => {
    const agora = new Date("2024-01-01T12:00:00Z")
    const tentativas: TentativaRateLimit[] = [
      { createdAt: new Date("2024-01-01T11:57:00Z") }, // fora da janela de 60s
      { createdAt: new Date("2024-01-01T11:59:30Z") }, // dentro
    ]

    const resultado = calcularRateLimit(
      { chave: "test:123", limite: 3, janelaSegundos: 60 },
      tentativas,
      agora,
    )

    expect(resultado.permitido).toBe(true)
    expect(resultado.tentativas).toBe(2) // só conta a que está dentro + a nova
  })

  it("calcula resetaEm baseado na tentativa mais antiga", () => {
    const agora = new Date("2024-01-01T12:00:00Z")
    const tentativas: TentativaRateLimit[] = [
      { createdAt: new Date("2024-01-01T11:59:20Z") }, // mais antiga
      { createdAt: new Date("2024-01-01T11:59:40Z") },
      { createdAt: new Date("2024-01-01T11:59:50Z") },
    ]

    const resultado = calcularRateLimit(
      { chave: "test:123", limite: 3, janelaSegundos: 60 },
      tentativas,
      agora,
    )

    expect(resultado.permitido).toBe(false)
    // resetaEm = 11:59:20 + 60s = 12:00:20
    expect(resultado.resetaEm?.toISOString()).toBe("2024-01-01T12:00:20.000Z")
  })
})
