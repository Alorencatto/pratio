import { describe, expect, it } from "vitest"

import { chavePreparo } from "./tools-comum"

describe("chave de preparo MCP", () => {
  it("reusa a chave enviada pelo cliente", () => {
    expect(chavePreparo("tok", "abc")).toBe("abc")
  })

  it("deriva chave estável da intenção quando não há idempotencyKey", () => {
    const a = chavePreparo("tok", undefined, { tipo: "PEDIDO_CANCELAR", numero: 1 })
    const b = chavePreparo("tok", undefined, { tipo: "PEDIDO_CANCELAR", numero: 1 })
    const c = chavePreparo("tok", undefined, { tipo: "PEDIDO_CANCELAR", numero: 2 })
    expect(a).toBe(b)
    expect(a).toMatch(/^mcp:tok:auto:/)
    expect(a).not.toBe(c)
  })
})
