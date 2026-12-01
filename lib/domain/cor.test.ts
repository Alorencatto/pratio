import { describe, expect, it } from "vitest"

import { corComContraste, corDeMarcaAceitavel, melhorTextoSobre, normalizarHex, razaoDeContraste } from "./cor"

describe("normalizarHex", () => {
  it.each([
    ["#16a34a", "#16A34A"],
    ["16A34A", "#16A34A"],
    ["#1a3", "#11AA33"],
    ["  #ffffff ", "#FFFFFF"],
  ])("normaliza %s", (entrada, esperado) => {
    expect(normalizarHex(entrada)).toBe(esperado)
  })
  it.each(["", "#12", "verde", "#GGGGGG", "#1234567"])("recusa %s", (entrada) => {
    expect(normalizarHex(entrada)).toBeNull()
  })
})

describe("contraste WCAG", () => {
  it("preto sobre branco dá 21:1", () => {
    expect(razaoDeContraste("#000000", "#FFFFFF")).toBeCloseTo(21, 5)
  })
  it("o verde padrão do tenant (#16a34a) tem texto preto com contraste acima de 4,5:1", () => {
    const { texto, contraste } = melhorTextoSobre("#16a34a")
    expect(texto).toBe("#000000")
    expect(contraste).toBeGreaterThan(6)
  })
  it("o par preto/branco sempre atinge 4,5:1, qualquer que seja a cor", () => {
    for (const hex of ["#777777", "#FFEB3B", "#1B4332", "#F0F0F0"]) {
      expect(melhorTextoSobre(hex).contraste).toBeGreaterThanOrEqual(4.5)
    }
  })
  it("aceita marcas visíveis sobre o fundo branco (3:1 ou mais)", () => {
    expect(corDeMarcaAceitavel("#16A34A")).toBe(true)
    expect(corDeMarcaAceitavel("#1B4332")).toBe(true)
    expect(corDeMarcaAceitavel("#777777")).toBe(true)
  })
  it("recusa cores claras demais para destacar sobre o fundo branco", () => {
    expect(corDeMarcaAceitavel("#F0F0F0")).toBe(false)
    expect(corDeMarcaAceitavel("#FFEB3B")).toBe(false)
  })
  it("deriva tons da marca legíveis em superfícies clara e escura", () => {
    const noClaro = corComContraste("#16A34A", "#FFFFFF", 4.5, "#000000")
    const noEscuro = corComContraste("#16A34A", "#171D19", 4.5, "#FFFFFF")
    expect(razaoDeContraste(noClaro, "#FFFFFF")).toBeGreaterThanOrEqual(4.5)
    expect(razaoDeContraste(noEscuro, "#171D19")).toBeGreaterThanOrEqual(4.5)
  })
})
