import { describe, expect, it } from "vitest"

import {
  LIMITE_PORCOES_POR_EMBALAGEM,
  calcularPorcoesPorEmbalagem,
  porcoesForamAjustadasManualmente,
  sugerirPorcao,
} from "./porcoes"

describe("porções por embalagem (RF-1006)", () => {
  it("divide o peso líquido pela porção e arredonda para uma casa decimal", () => {
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 400, porcaoQuantidade: 200, porcaoUnidade: "G" })).toEqual({ valor: 2, motivo: null })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 400, porcaoQuantidade: 3, porcaoUnidade: "G" })).toEqual({ valor: 133.3, motivo: null })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 500, porcaoQuantidade: 400, porcaoUnidade: "G" })).toEqual({ valor: 1.3, motivo: null })
  })

  it("não calcula sem peso, sem porção ou sem unidade", () => {
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: null, porcaoQuantidade: 200, porcaoUnidade: "G" })).toEqual({ valor: null, motivo: "PESO_AUSENTE" })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 0, porcaoQuantidade: 200, porcaoUnidade: "G" })).toEqual({ valor: null, motivo: "PESO_AUSENTE" })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 400, porcaoQuantidade: null, porcaoUnidade: "G" })).toEqual({ valor: null, motivo: "PORCAO_AUSENTE" })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 400, porcaoQuantidade: 0, porcaoUnidade: "G" })).toEqual({ valor: null, motivo: "PORCAO_AUSENTE" })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 400, porcaoQuantidade: 200, porcaoUnidade: null })).toEqual({ valor: null, motivo: "UNIDADE_AUSENTE" })
  })

  it("não calcula porção em unidade ou mililitro", () => {
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 400, porcaoQuantidade: 200, porcaoUnidade: "UN" })).toEqual({ valor: null, motivo: "UNIDADE_NAO_SUPORTADA" })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 400, porcaoQuantidade: 200, porcaoUnidade: "ML" })).toEqual({ valor: null, motivo: "UNIDADE_NAO_SUPORTADA" })
  })

  it("nunca divide por zero nem devolve número infinito", () => {
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: Number.POSITIVE_INFINITY, porcaoQuantidade: 200, porcaoUnidade: "G" })).toEqual({ valor: null, motivo: "PESO_AUSENTE" })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: Number.NaN, porcaoQuantidade: 200, porcaoUnidade: "G" })).toEqual({ valor: null, motivo: "PESO_AUSENTE" })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: 0.0001, porcaoQuantidade: 10_000, porcaoUnidade: "G" })).toEqual({ valor: null, motivo: "RESULTADO_INVALIDO" })
  })

  it("respeita o limite aceito pela coluna", () => {
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: LIMITE_PORCOES_POR_EMBALAGEM, porcaoQuantidade: 1, porcaoUnidade: "G" })).toEqual({ valor: LIMITE_PORCOES_POR_EMBALAGEM, motivo: null })
    expect(calcularPorcoesPorEmbalagem({ pesoLiquidoG: LIMITE_PORCOES_POR_EMBALAGEM + 1, porcaoQuantidade: 1, porcaoUnidade: "G" })).toEqual({ valor: null, motivo: "LIMITE_EXCEDIDO" })
  })

  it("sugere a porção a partir do peso e das porções", () => {
    expect(sugerirPorcao({ pesoLiquidoG: 400, porcoesPorEmbalagem: 2, porcaoUnidade: "G" })).toBe(200)
    expect(sugerirPorcao({ pesoLiquidoG: 400, porcoesPorEmbalagem: 3 })).toBe(133.3)
    expect(sugerirPorcao({ pesoLiquidoG: 400, porcoesPorEmbalagem: 2, porcaoUnidade: "ML" })).toBeNull()
    expect(sugerirPorcao({ pesoLiquidoG: 400, porcoesPorEmbalagem: 0 })).toBeNull()
  })

  it("detecta quando o valor salvo difere do cálculo atual", () => {
    expect(porcoesForamAjustadasManualmente(3, 2)).toBe(true)
    expect(porcoesForamAjustadasManualmente(2, 2)).toBe(false)
    expect(porcoesForamAjustadasManualmente(2.1, 2)).toBe(true)
    expect(porcoesForamAjustadasManualmente(3, null)).toBe(true)
    expect(porcoesForamAjustadasManualmente(null, 2)).toBe(false)
  })
})
