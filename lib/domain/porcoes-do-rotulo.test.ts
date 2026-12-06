import { describe, expect, it } from "vitest"

import {
  calcularPorcaoApartirDePorcoes,
  calcularPorcoesPorEmbalagem,
  porcoesEstaoAutomaticas,
} from "@/lib/domain/porcoes-do-rotulo"

describe("porções do rótulo RF-1006 / #162", () => {
  it("calcula peso ÷ porção com 1 casa decimal", () => {
    expect(calcularPorcoesPorEmbalagem({
      pesoLiquidoG: 400, porcaoQuantidade: 200, porcaoUnidade: "G",
    })).toEqual({ valor: 2, motivo: null })
    expect(calcularPorcoesPorEmbalagem({
      pesoLiquidoG: 250, porcaoQuantidade: 100, porcaoUnidade: "G",
    })).toEqual({ valor: 2.5, motivo: null })
  })

  it("não calcula com campos vazios, UN ou ml", () => {
    expect(calcularPorcoesPorEmbalagem({
      pesoLiquidoG: null, porcaoQuantidade: 200, porcaoUnidade: "G",
    }).motivo).toMatch(/peso líquido/i)
    expect(calcularPorcoesPorEmbalagem({
      pesoLiquidoG: 400, porcaoQuantidade: 0, porcaoUnidade: "G",
    }).motivo).toMatch(/porção/i)
    expect(calcularPorcoesPorEmbalagem({
      pesoLiquidoG: 400, porcaoQuantidade: 200, porcaoUnidade: "UN",
    }).motivo).toMatch(/unidade/i)
    expect(calcularPorcoesPorEmbalagem({
      pesoLiquidoG: 400, porcaoQuantidade: 200, porcaoUnidade: "ML",
    }).motivo).toMatch(/ml/i)
  })

  it("sugere a porção a partir do número de porções", () => {
    expect(calcularPorcaoApartirDePorcoes({
      pesoLiquidoG: 400, porcoesPorEmbalagem: 2, porcaoUnidade: "G",
    })).toEqual({ valor: 200, motivo: null })
  })

  it("reconhece valor automático vs manual", () => {
    expect(porcoesEstaoAutomaticas(2, 2)).toBe(true)
    expect(porcoesEstaoAutomaticas(2.5, 2.5)).toBe(true)
    expect(porcoesEstaoAutomaticas(3, 2)).toBe(false)
  })
})
