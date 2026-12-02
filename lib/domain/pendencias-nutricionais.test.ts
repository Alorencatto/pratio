import { describe, expect, it } from "vitest"

import { cardapioCobreSemana, intervaloDaSemana, ordenarPendencias } from "./pendencias-nutricionais"

describe("pendências nutricionais", () => {
  it("começa a semana na segunda", () => {
    expect(intervaloDaSemana("2026-12-02")).toEqual({ inicio: "2026-11-30", fim: "2026-12-06" })
  })

  it("reconhece cardápio que cruza a semana", () => {
    expect(cardapioCobreSemana("2026-12-01", "2026-12-07", "2026-11-30", "2026-12-06")).toBe(true)
    expect(cardapioCobreSemana("2026-12-07", "2026-12-13", "2026-11-30", "2026-12-06")).toBe(false)
  })

  it("ordena a semana antes e o desatualizado antes do incompleto", () => {
    const ordenadas = ordenarPendencias([
      { id: "fora-incompleto", naSemana: false, estado: "INCOMPLETO" as const },
      { id: "semana-incompleto", naSemana: true, estado: "INCOMPLETO" as const },
      { id: "fora-desatualizado", naSemana: false, estado: "DESATUALIZADO" as const },
      { id: "semana-desatualizado", naSemana: true, estado: "DESATUALIZADO" as const },
    ])
    expect(ordenadas.map((item) => item.id)).toEqual([
      "semana-desatualizado",
      "semana-incompleto",
      "fora-desatualizado",
      "fora-incompleto",
    ])
  })
})