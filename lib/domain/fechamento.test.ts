import { describe, expect, it } from "vitest"

import {
  calcularFechamento,
  encerrarVigenciaNoDiaAnterior,
  ehPrimeiroDiaDoMes,
  ratearCustoIndiretoNoPeriodo,
} from "./fechamento"

describe("fechamento", () => {
  it("exige vigenteDesde no primeiro dia do mês", () => {
    expect(ehPrimeiroDiaDoMes("2026-03-01")).toBe(true)
    expect(ehPrimeiroDiaDoMes("2026-03-15")).toBe(false)
  })

  it("encerra a vigência anterior no dia anterior ao novo início", () => {
    expect(encerrarVigenciaNoDiaAnterior("2026-03-01")).toBe("2026-02-28")
    expect(encerrarVigenciaNoDiaAnterior("2026-01-01")).toBe("2025-12-31")
  })

  it("rateia o mês cheio pelo valor mensal inteiro", () => {
    expect(
      ratearCustoIndiretoNoPeriodo({
        valorMensalCentavos: 30000,
        vigenteDesde: "2026-03-01",
        vigenteAte: null,
        periodo: { de: "2026-03-01", ate: "2026-03-31" },
      }),
    ).toBe(30000)
  })

  it("rateia período parcial pelos dias dentro da vigência", () => {
    // 10 de 30 dias em abril → 1/3 de 30000 = 10000
    expect(
      ratearCustoIndiretoNoPeriodo({
        valorMensalCentavos: 30000,
        vigenteDesde: "2026-04-01",
        vigenteAte: "2026-04-30",
        periodo: { de: "2026-04-01", ate: "2026-04-10" },
      }),
    ).toBe(10000)
  })

  it("ignora custo encerrado fora do período", () => {
    expect(
      ratearCustoIndiretoNoPeriodo({
        valorMensalCentavos: 12000,
        vigenteDesde: "2026-01-01",
        vigenteAte: "2026-01-31",
        periodo: { de: "2026-03-01", ate: "2026-03-31" },
      }),
    ).toBe(0)
  })

  it("usa o valor histórico do mês, não o valor atual de outra vigência", () => {
    const janeiro = ratearCustoIndiretoNoPeriodo({
      valorMensalCentavos: 10000,
      vigenteDesde: "2026-01-01",
      vigenteAte: "2026-02-28",
      periodo: { de: "2026-01-01", ate: "2026-01-31" },
    })
    const marco = ratearCustoIndiretoNoPeriodo({
      valorMensalCentavos: 15000,
      vigenteDesde: "2026-03-01",
      vigenteAte: null,
      periodo: { de: "2026-03-01", ate: "2026-03-31" },
    })
    expect(janeiro).toBe(10000)
    expect(marco).toBe(15000)
  })

  it("arredonda centavos de forma estável em mês com 31 dias", () => {
    // 1 dia de 31 → 10000/31 ≈ 322.58 → 323
    expect(
      ratearCustoIndiretoNoPeriodo({
        valorMensalCentavos: 10000,
        vigenteDesde: "2026-01-01",
        vigenteAte: null,
        periodo: { de: "2026-01-15", ate: "2026-01-15" },
      }),
    ).toBe(323)
  })

  it("calcula margem, indiretos e resultado sem dupla contagem", () => {
    expect(
      calcularFechamento({
        receitaLiquidaCentavos: 100000,
        custoDiretoCentavos: 40000,
        custosIndiretosCentavos: 15000,
      }),
    ).toEqual({
      receitaLiquidaCentavos: 100000,
      custoDiretoCentavos: 40000,
      margemContribuicaoCentavos: 60000,
      custosIndiretosCentavos: 15000,
      resultadoCentavos: 45000,
    })
  })

  it("permite resultado negativo e período sem custos indiretos", () => {
    expect(
      calcularFechamento({
        receitaLiquidaCentavos: 10000,
        custoDiretoCentavos: 8000,
        custosIndiretosCentavos: 5000,
      }).resultadoCentavos,
    ).toBe(-3000)
    expect(
      calcularFechamento({
        receitaLiquidaCentavos: 50000,
        custoDiretoCentavos: 20000,
        custosIndiretosCentavos: 0,
      }),
    ).toMatchObject({ margemContribuicaoCentavos: 30000, resultadoCentavos: 30000 })
  })
})
