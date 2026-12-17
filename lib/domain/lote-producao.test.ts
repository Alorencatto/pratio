import { describe, expect, it } from "vitest"

import { sugerirCodigoDoLote, sugerirLotesDosItens, validadeSugeridaDaProducao } from "./lote-producao"

describe("lote de produção (#195)", () => {
  it("sugere código legível com a data e a sequência do item", () => {
    expect(sugerirCodigoDoLote("2026-12-15", 1)).toBe("OP-20261215-1")
    expect(sugerirCodigoDoLote("2026-01-04", 12)).toBe("OP-20260104-12")
  })

  it("sugere validade pelos dias do produto e deixa em branco sem dias", () => {
    expect(validadeSugeridaDaProducao("2026-12-15", 3)).toBe("2026-12-18")
    expect(validadeSugeridaDaProducao("2026-12-15", 0)).toBe("2026-12-15")
    expect(validadeSugeridaDaProducao("2026-12-15", null)).toBeUndefined()
    expect(validadeSugeridaDaProducao("2026-12-15", undefined)).toBeUndefined()
  })

  it("monta os lotes sugeridos só para produtos estocáveis com produção", () => {
    const lotes = sugerirLotesDosItens("2026-12-15", [
      { produtoId: "pao", estocavel: true, validadeDias: 3, quantidadeProduzida: 8 },
      { produtoId: "bolo", estocavel: true, validadeDias: null, quantidadeProduzida: 2 },
      { produtoId: "suco", estocavel: false, validadeDias: 5, quantidadeProduzida: 4 },
      { produtoId: "torta", estocavel: true, validadeDias: 2, quantidadeProduzida: 0 },
    ])
    expect(lotes).toEqual({
      pao: { codigoLote: "OP-20261215-1", validade: "2026-12-18" },
      bolo: { codigoLote: "OP-20261215-2" },
    })
  })
})
