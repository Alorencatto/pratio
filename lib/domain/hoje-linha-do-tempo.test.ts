import { describe, expect, it } from "vitest"

import {
  atribuirFaixas,
  minutosDeHorario,
  montarLinhaDoTempoDeEntregas,
} from "./hoje-linha-do-tempo"

const base = {
  cliente: "Ana",
  status: "CONFIRMADO" as const,
  tipoEntrega: "ENTREGA" as const,
}

describe("hoje-linha-do-tempo", () => {
  it("converte horário e rejeita inválidos", () => {
    expect(minutosDeHorario("11:30")).toBe(11 * 60 + 30)
    expect(minutosDeHorario("9:05")).toBe(9 * 60 + 5)
    expect(minutosDeHorario("25:00")).toBeNull()
    expect(minutosDeHorario(null)).toBeNull()
  })

  it("separa sem horário e posiciona cartões no eixo das janelas", () => {
    const linha = montarLinhaDoTempoDeEntregas([
      { id: "1", numero: 1, janelaInicio: "11:00", janelaFim: "12:00", ...base },
      { id: "2", numero: 2, janelaInicio: null, janelaFim: null, ...base, cliente: "Bia" },
      { id: "3", numero: 3, janelaInicio: "14:00", janelaFim: "15:00", ...base, cliente: "Cia" },
    ])

    expect(linha.semHorario).toHaveLength(1)
    expect(linha.semHorario[0]?.id).toBe("2")
    expect(linha.comHorario).toHaveLength(2)
    expect(linha.eixoInicioMinutos).toBeLessThanOrEqual(11 * 60)
    expect(linha.eixoFimMinutos).toBeGreaterThanOrEqual(15 * 60)
    expect(linha.comHorario[0]?.esquerdaPercentual).toBeLessThan(linha.comHorario[1]?.esquerdaPercentual ?? 0)
  })

  it("coloca sobreposições em faixas distintas", () => {
    const comFaixa = atribuirFaixas([
      { id: "a", inicioMinutos: 600, fimMinutos: 700 },
      { id: "b", inicioMinutos: 650, fimMinutos: 750 },
      { id: "c", inicioMinutos: 700, fimMinutos: 800 },
    ])
    expect(comFaixa.find((i) => i.id === "a")?.faixa).toBe(0)
    expect(comFaixa.find((i) => i.id === "b")?.faixa).toBe(1)
    expect(comFaixa.find((i) => i.id === "c")?.faixa).toBe(0)
  })

  it("não omite pedido só com início ou só com fim", () => {
    const linha = montarLinhaDoTempoDeEntregas([
      { id: "1", numero: 1, janelaInicio: "10:00", janelaFim: null, ...base },
      { id: "2", numero: 2, janelaInicio: null, janelaFim: "18:00", ...base, cliente: "Bia" },
    ])
    expect(linha.comHorario).toHaveLength(2)
    expect(linha.semHorario).toHaveLength(0)
  })
})
