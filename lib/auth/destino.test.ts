import { describe, expect, it } from "vitest"

import { destinoSeguro } from "./destino"

describe("destinoSeguro (redirecionamento aberto)", () => {
  it("aceita só caminhos internos", () => {
    expect(destinoSeguro("/hoje")).toBe("/hoje")
    expect(destinoSeguro("/pedidos?status=novo")).toBe("/pedidos?status=novo")
  })

  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", null, undefined, "hoje"])(
    "rejeita %s",
    (valor) => {
      expect(destinoSeguro(valor)).toBe("/hoje")
    },
  )
})
