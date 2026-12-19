import { describe, expect, it } from "vitest"

import {
  alertaDeDesvioDeRendimento,
  desvioDeRendimentoPercent,
  mediaDosUltimosRendimentos,
  rendimentoObservadoNaFicha,
  rendimentosEsperadosDoDia,
  resumirRendimentoReal,
} from "./rendimento-real"

describe("rendimento real (#204)", () => {
  it("normaliza o lote para a escala da ficha", () => {
    expect(rendimentoObservadoNaFicha({ qtdeEsperada: 20, qtdeReal: 18.4 }, 10)).toBeCloseTo(9.2)
  })

  it("a média usa só os últimos N registros e não inventa valor sem amostra", () => {
    const registros = [
      { qtdeEsperada: 10, qtdeReal: 9 },
      { qtdeEsperada: 10, qtdeReal: 9.2 },
      { qtdeEsperada: 10, qtdeReal: 9.4 },
      { qtdeEsperada: 10, qtdeReal: 8 },
      { qtdeEsperada: 10, qtdeReal: 8 },
      { qtdeEsperada: 10, qtdeReal: 1 },
    ]
    expect(mediaDosUltimosRendimentos(registros, 10, 5)).toBeCloseTo(8.72)
    expect(mediaDosUltimosRendimentos([], 10, 5)).toBeNull()
  })

  it("calcula o desvio e dispara o alerta só acima do limiar", () => {
    expect(desvioDeRendimentoPercent(9.2, 10)).toBeCloseTo(8)
    expect(alertaDeDesvioDeRendimento(8, 10)).toBe(false)
    expect(alertaDeDesvioDeRendimento(10, 10)).toBe(false)
    expect(alertaDeDesvioDeRendimento(10.01, 10)).toBe(true)
    expect(resumirRendimentoReal(
      [{ qtdeEsperada: 10, qtdeReal: 8.5 }],
      10,
      { janela: 5, limiarPercent: 10 },
    )).toMatchObject({ mediaObservada: 8.5, alerta: true, quantidadeRegistros: 1 })
  })

  it("soma o rendimento esperado das receitas e sub-receitas do dia", () => {
    const receitas = new Map([
      ["molho", {
        id: "molho",
        nome: "Molho",
        rendimentoQtde: 1000,
        rendimentoUnidade: "G" as const,
        perdaPercent: 0,
        itens: [],
      }],
      ["massa", {
        id: "massa",
        nome: "Massa",
        rendimentoQtde: 10,
        rendimentoUnidade: "UN" as const,
        perdaPercent: 0,
        itens: [{ subReceitaId: "molho", quantidade: 200, unidade: "G" as const }],
      }],
    ])
    const produtos = new Map([
      ["marmita", {
        id: "marmita",
        itens: [{ receitaId: "massa", quantidade: 1, unidade: "UN" as const }],
      }],
    ])
    const esperados = rendimentosEsperadosDoDia(produtos, receitas, [{ produtoId: "marmita", quantidade: 8 }])
    expect(esperados).toEqual([
      { receitaId: "massa", nome: "Massa", qtdeEsperada: 8, unidade: "UN" },
      { receitaId: "molho", nome: "Molho", qtdeEsperada: 160, unidade: "G" },
    ])
  })
})
