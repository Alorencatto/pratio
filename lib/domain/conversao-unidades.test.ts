import { describe, expect, it } from "vitest"

import { paraUnidadeBase, unidadeBaseDe } from "./conversao-unidades"

describe("unidadeBaseDe", () => {
  it.each([
    ["G", "G"],
    ["KG", "G"],
    ["ML", "ML"],
    ["L", "ML"],
    ["UN", "UN"],
  ])("%s vira base %s", (entrada, esperado) => {
    expect(unidadeBaseDe(entrada as never)).toBe(esperado)
  })
})

describe("paraUnidadeBase", () => {
  it.each([
    [1, "KG", 1000],
    [0.5, "KG", 500],
    [2, "L", 2000],
    [250, "G", 250],
    [1.5, "KG", 1500],
    [0.001, "KG", 1],
    [3, "UN", 3],
  ])("%s %s = %s na base", (quantidade, unidade, esperado) => {
    expect(paraUnidadeBase(quantidade, unidade as never)).toBe(esperado)
  })

  it("arredonda para 3 casas, como o banco", () => {
    expect(paraUnidadeBase(0.0004, "KG")).toBe(0.4)
  })

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])("recusa quantidade %s", (quantidade) => {
    expect(() => paraUnidadeBase(quantidade, "G")).toThrow(/maior que zero/)
  })
})
