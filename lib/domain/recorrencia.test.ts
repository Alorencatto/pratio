import { describe, expect, it } from "vitest"
import { proximaDataRecorrente } from "./recorrencia"

describe("proximaDataRecorrente", () => {
  it("respeita a âncora quinzenal e os dias selecionados", () => {
    expect(proximaDataRecorrente({ inicio: "2026-12-07", frequencia: "QUINZENAL", diasSemana: [1, 3], depoisDe: "2026-12-09" })).toBe("2026-12-21")
  })

  it("ajusta o dia mensal ao fim do mês sem mudar a âncora", () => {
    expect(proximaDataRecorrente({ inicio: "2026-01-31", frequencia: "MENSAL", diasSemana: [], depoisDe: "2026-02-28" })).toBe("2026-03-31")
  })
})
