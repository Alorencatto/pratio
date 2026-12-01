import { createHmac } from "node:crypto"
import { describe, expect, it } from "vitest"

import { exigirSegredoCron, verificarAssinaturaHmac, verificarSegredoConstante } from "./segredo-interno"

describe("proteção de cron e webhook (#28)", () => {
  it("compara segredos em tempo constante", () => {
    expect(verificarSegredoConstante("segredo-123", "segredo-123")).toBe(true)
    expect(verificarSegredoConstante("segredo-124", "segredo-123")).toBe(false)
    expect(verificarSegredoConstante("", "segredo-123")).toBe(false)
    expect(verificarSegredoConstante("segredo-123", undefined)).toBe(false)
  })

  it("valida assinatura HMAC-SHA256 com ou sem prefixo sha256=", () => {
    const corpo = JSON.stringify({ evento: "PAYMENT_CONFIRMED" })
    const segredo = "whsec_teste_pratio"
    const hmac = createHmac("sha256", segredo).update(corpo, "utf8").digest("hex")
    expect(verificarAssinaturaHmac(corpo, hmac, segredo)).toBe(true)
    expect(verificarAssinaturaHmac(corpo, `sha256=${hmac}`, segredo)).toBe(true)
    expect(verificarAssinaturaHmac(corpo, "invalida", segredo)).toBe(false)
  })

  it("exige Bearer ou x-cron-secret válido", () => {
    const reqValida = new Request("http://localhost/api/cron/teste", {
      headers: { authorization: "Bearer cron-ok" },
    })
    expect(() => exigirSegredoCron(reqValida, "cron-ok")).not.toThrow()

    const reqInvalida = new Request("http://localhost/api/cron/teste", {
      headers: { authorization: "Bearer errado" },
    })
    expect(() => exigirSegredoCron(reqInvalida, "cron-ok")).toThrow()
  })
})
