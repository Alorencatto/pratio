import { describe, expect, it } from "vitest"

import {
  agregarConsumoReal,
  calcularCmvDominio,
  custosUnitariosImplicitos,
  quantidadeConsumidaDaLinha,
  type InsumoParaValoracao,
  type MovimentacaoParaCmv,
} from "./cmv"

describe("RF-908 CMV domínio", () => {
  it("conta baixa em vários lotes pela soma de saldoAnterior − saldoAtual", () => {
    const linhas: MovimentacaoParaCmv[] = [
      { insumoId: "frango", tipoItem: "INSUMO", tipo: "PRODUCAO", saldoAnterior: 2000, saldoAtual: 1200 },
      { insumoId: "frango", tipoItem: "INSUMO", tipo: "PRODUCAO", saldoAnterior: 1200, saldoAtual: 500 },
      { insumoId: "frango", tipoItem: "INSUMO", tipo: "PERDA", saldoAnterior: 500, saldoAtual: 200 },
    ]
    // 800 + 700 + 300 = 1800
    expect(agregarConsumoReal(linhas).get("frango")?.toNumber()).toBe(1800)
    expect(quantidadeConsumidaDaLinha(linhas[0]!).toNumber()).toBe(800)
  })

  it("ignora ENTRADA e tipoItem PRODUTO", () => {
    const linhas: MovimentacaoParaCmv[] = [
      { insumoId: "frango", tipoItem: "INSUMO", tipo: "ENTRADA", saldoAnterior: 0, saldoAtual: 1000 },
      { insumoId: null, tipoItem: "PRODUTO", tipo: "SAIDA", saldoAnterior: 10, saldoAtual: 5 },
      { insumoId: "frango", tipoItem: "INSUMO", tipo: "AJUSTE", saldoAnterior: 100, saldoAtual: 150 },
    ]
    expect(agregarConsumoReal(linhas).size).toBe(0)
  })

  it("10 marmitas × 150 g = 1.500 g teórico vs 1.800 g real a R$ 0,03/g → desvio R$ 9,00", () => {
    // R$ 0,03/g = 3 centavos/g. CMV teórico = 1500 × 3 = 4500 centavos.
    const insumos: InsumoParaValoracao[] = [{
      insumoId: "frango",
      nome: "Frango",
      unidadeBase: "G",
      custoBaseCentavos: 3,
      quantidadeTeorica: 1500,
      quantidadeReal: 1800,
    }]
    const movs: MovimentacaoParaCmv[] = [
      { insumoId: "frango", tipoItem: "INSUMO", tipo: "PRODUCAO", saldoAnterior: 2000, saldoAtual: 500 },
      { insumoId: "frango", tipoItem: "INSUMO", tipo: "PERDA", saldoAnterior: 500, saldoAtual: 200 },
    ]
    const r = calcularCmvDominio({
      cmvTeoricoCentavos: 4500,
      receitaBaseCentavos: 20000,
      insumos,
      movimentacoes: movs,
    })
    expect(r.cmvTeoricoCentavos).toBe(4500)
    expect(r.cmvRealCentavos).toBe(5400) // 1800 × 3
    expect(r.desvioCentavos).toBe(900) // R$ 9,00
    const linha = r.porInsumo.find((l) => l.insumoId === "frango")!
    expect(linha.diferencaQuantidade).toBe(300)
    expect(linha.diferencaCentavos).toBe(900)
    expect(r.causas.perdasCentavos).toBe(900) // 300 g × 3
    expect(r.cmvTeoricoPercentual).toBe("22,5%")
    expect(r.desvioPercentualReceita).toBe("4,5%")
  })

  it("garante Σ teórico por insumo = CMV teórico via c_i implícito", () => {
    const insumos: InsumoParaValoracao[] = [
      { insumoId: "a", nome: "A", unidadeBase: "G", custoBaseCentavos: 2, quantidadeTeorica: 100, quantidadeReal: 0 },
      { insumoId: "b", nome: "B", unidadeBase: "G", custoBaseCentavos: 4, quantidadeTeorica: 50, quantidadeReal: 0 },
    ]
    // pesos: 200 + 200 = 400; CMV 1000 → c_a = 1000*2/400 = 5; c_b = 1000*4/400 = 10
    const custos = custosUnitariosImplicitos(insumos, 1000)
    expect(custos.get("a")?.toNumber()).toBe(5)
    expect(custos.get("b")?.toNumber()).toBe(10)
    const teorico = 100 * 5 + 50 * 10
    expect(teorico).toBe(1000)
  })

  it("usa custo base quando qT = 0 (perda sem venda que explique)", () => {
    const insumos: InsumoParaValoracao[] = [{
      insumoId: "oleo",
      nome: "Óleo",
      unidadeBase: "ML",
      custoBaseCentavos: 1.5,
      quantidadeTeorica: 0,
      quantidadeReal: 100,
    }]
    const r = calcularCmvDominio({
      cmvTeoricoCentavos: 0,
      receitaBaseCentavos: 0,
      insumos,
      movimentacoes: [
        { insumoId: "oleo", tipoItem: "INSUMO", tipo: "PERDA", saldoAnterior: 100, saldoAtual: 0 },
      ],
    })
    expect(r.cmvRealCentavos).toBe(150) // 100 × 1,5 → ROUND_HALF_UP
    expect(r.cmvTeoricoPercentual).toBeNull()
    expect(r.desvioPercentualReceita).toBeNull()
  })

  it("arredonda CMV real só no total (ROUND_HALF_UP)", () => {
    const insumos: InsumoParaValoracao[] = [
      { insumoId: "x", nome: "X", unidadeBase: "G", custoBaseCentavos: 0.333, quantidadeTeorica: 0, quantidadeReal: 1 },
      { insumoId: "y", nome: "Y", unidadeBase: "G", custoBaseCentavos: 0.333, quantidadeTeorica: 0, quantidadeReal: 1 },
    ]
    const r = calcularCmvDominio({
      cmvTeoricoCentavos: 0,
      receitaBaseCentavos: 100,
      insumos,
      movimentacoes: [
        { insumoId: "x", tipoItem: "INSUMO", tipo: "SAIDA", saldoAnterior: 1, saldoAtual: 0 },
        { insumoId: "y", tipoItem: "INSUMO", tipo: "SAIDA", saldoAnterior: 1, saldoAtual: 0 },
      ],
    })
    // 0.333 + 0.333 = 0.666 → 1 centavo
    expect(r.cmvRealCentavos).toBe(1)
  })
})
