import { describe, expect, it } from "vitest"

import { estadoDosModulos, modulosPadraoDoTipo } from "./modulos"

/** Tabela da seção 4 do documento: ✅ = ativo por padrão. */
describe("modulosPadraoDoTipo (seção 4)", () => {
  it("marmita fit liga nutrição, entregas, assinaturas e financeiro", () => {
    expect(modulosPadraoDoTipo("MARMITA_FIT").sort()).toEqual(["ASSINATURAS", "ENTREGAS", "FINANCEIRO", "NUTRICAO"])
  })
  it("marmita tradicional não liga nutrição", () => {
    expect(modulosPadraoDoTipo("MARMITA_TRADICIONAL").sort()).toEqual(["ASSINATURAS", "ENTREGAS", "FINANCEIRO"])
  })
  it("doceria liga só o financeiro", () => {
    expect(modulosPadraoDoTipo("DOCERIA")).toEqual(["FINANCEIRO"])
  })
  it("outro liga só o financeiro", () => {
    expect(modulosPadraoDoTipo("OUTRO")).toEqual(["FINANCEIRO"])
  })
  it("estoque começa desligado em todos os tipos", () => {
    for (const tipo of ["MARMITA_FIT", "MARMITA_TRADICIONAL", "DOCERIA", "OUTRO"] as const) {
      expect(modulosPadraoDoTipo(tipo)).not.toContain("ESTOQUE")
    }
  })
  it("estadoDosModulos devolve todos os módulos opcionais, ativos ou não", () => {
    expect(estadoDosModulos("DOCERIA")).toEqual({
      NUTRICAO: false,
      ENTREGAS: false,
      ASSINATURAS: false,
      ESTOQUE: false,
      FINANCEIRO: true,
    })
  })
})
