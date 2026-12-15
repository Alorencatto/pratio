import { describe, expect, it } from "vitest"

import {
  desvioPercentualDoRendimento,
  mediaDosUltimosRendimentos,
  resumirRendimentoReal,
} from "./rendimento-real"

describe("rendimento-real (#204)", () => {
  it("média usa só os últimos N", () => {
    const regs = [
      { qtdeEsperada: 10, qtdeReal: 9 },
      { qtdeEsperada: 10, qtdeReal: 9.5 },
      { qtdeEsperada: 10, qtdeReal: 8 },
      { qtdeEsperada: 10, qtdeReal: 7 },
      { qtdeEsperada: 10, qtdeReal: 9 },
      { qtdeEsperada: 10, qtdeReal: 1 }, // fora da janela de 5
    ]
    expect(mediaDosUltimosRendimentos(regs, 5)).toBe(8.5)
  })

  it("desvio e alerta em 10%", () => {
    expect(desvioPercentualDoRendimento(9, 10)).toBe(-10)
    const resumo = resumirRendimentoReal(
      [
        { qtdeEsperada: 10, qtdeReal: 9 },
        { qtdeEsperada: 10, qtdeReal: 9 },
      ],
      10,
    )
    expect(resumo).toMatchObject({ mediaReal: 9, desvioPercentual: -10, alertaDesvio: true, amostras: 2 })
  })

  it("sem registros devolve null", () => {
    expect(resumirRendimentoReal([], 10)).toBeNull()
  })
})
