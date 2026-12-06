import { describe, expect, it } from "vitest"

import { montarPrevisaoDosProximosDias, nomeDoDiaDaSemana } from "./hoje-previsao"

describe("hoje-previsao", () => {
  it("nomeia o dia da semana pela data de calendário", () => {
    expect(nomeDoDiaDaSemana("2026-12-06")).toBe("Domingo")
    expect(nomeDoDiaDaSemana("2026-12-07")).toBe("Segunda")
  })

  it("completa sete dias, destaca o mais cheio e marca vazio", () => {
    const cheia = montarPrevisaoDosProximosDias("2026-12-06", [
      { data: "2026-12-07", unidades: 2 },
      { data: "2026-12-09", unidades: 7 },
      { data: "2026-12-10", unidades: 7 },
    ])
    expect(cheia.dias).toHaveLength(7)
    expect(cheia.dias[0]?.data).toBe("2026-12-07")
    expect(cheia.dias[2]?.unidades).toBe(7)
    expect(cheia.dias.filter((d) => d.maisCheio)).toHaveLength(2)
    expect(cheia.fraseMaisCheio).toBe("Quarta é o dia mais cheio: 7 unidades")
    expect(cheia.vazia).toBe(false)

    const vazia = montarPrevisaoDosProximosDias("2026-12-06", [])
    expect(vazia.vazia).toBe(true)
    expect(vazia.fraseMaisCheio).toBeNull()
    expect(montarPrevisaoDosProximosDias("2026-12-06", null).vazia).toBe(true)
  })
})
