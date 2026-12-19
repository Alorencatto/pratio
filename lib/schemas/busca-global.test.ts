import { describe, expect, it } from "vitest"

import { esquemaBuscaGlobal } from "./busca-global"

describe("esquema da busca global", () => {
  it("aceita termo vazio e apara espaços", () => {
    expect(esquemaBuscaGlobal.parse({})).toEqual({ q: "" })
    expect(esquemaBuscaGlobal.parse({ q: "  bolo " })).toEqual({ q: "bolo" })
  })

  it("recusa termo acima do limite", () => {
    expect(esquemaBuscaGlobal.safeParse({ q: "a".repeat(81) }).success).toBe(false)
  })
})
