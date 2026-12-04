import { describe, expect, it } from "vitest"
import { consultaEfetiva, intervaloDoPeriodo, periodoDaConsulta } from "./periodo-dos-pedidos"

const HOJE = "2026-12-04" as const

describe("periodo dos pedidos", () => {
  it("abre nos próximos 7 dias, que incluem o dia do pedido novo", () => {
    expect(periodoDaConsulta({})).toBe("semana")
    expect(intervaloDoPeriodo("semana", HOJE)).toEqual({ de: HOJE, ate: "2026-12-10" })
    expect(intervaloDoPeriodo("hoje", HOJE)).toEqual({ de: HOJE, ate: HOJE })
  })

  it("amanhã parte de hoje sem Date local", () => {
    expect(intervaloDoPeriodo("amanha", HOJE)).toEqual({ de: "2026-12-05", ate: "2026-12-05" })
  })

  it("todos tira o filtro de data e o intervalo manual preserva o que foi digitado", () => {
    expect(intervaloDoPeriodo("todos", HOJE, "2026-01-01", "2026-01-02")).toEqual({})
    expect(periodoDaConsulta({ de: "2026-11-01" })).toBe("personalizado")
    expect(intervaloDoPeriodo("personalizado", HOJE, "2026-11-01", null)).toEqual({ de: "2026-11-01" })
  })

  it("a lista pede 15 e o kanban pede o quadro do dia", () => {
    expect(consultaEfetiva({}, HOJE)).toMatchObject({ visao: "kanban", limite: 100, de: HOJE, ate: "2026-12-10" })
    expect(consultaEfetiva({ visao: "lista", periodo: "todos" }, HOJE)).toEqual({ periodo: "todos", visao: "lista", limite: 15 })
  })
})
