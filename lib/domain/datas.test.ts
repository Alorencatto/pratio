import { describe, expect, it } from "vitest"

import {
  daDataDoBanco,
  diasCivisInclusivos,
  ehDataValida,
  hojeNoFuso,
  intervaloCivilNoFuso,
  paraDataDoBanco,
} from "./datas"

describe("datas do pedido", () => {
  it("valida calendário sem parsing local e respeita fuso", () => {
    expect(ehDataValida("2026-02-29")).toBe(false)
    expect(ehDataValida("2024-02-29")).toBe(true)
    expect(hojeNoFuso("America/Sao_Paulo", new Date("2026-12-01T02:30:00Z"))).toBe("2026-11-30")
    expect(daDataDoBanco(paraDataDoBanco("2026-11-30"))).toBe("2026-11-30")
  })

  it("intervalo civil no fuso inclui 22:30 de Brasília no último dia", () => {
    const { gte, lt } = intervaloCivilNoFuso("2026-12-10", "2026-12-12", "America/Sao_Paulo")
    const as2230 = new Date("2026-12-13T01:30:00.000Z") // 22:30 de 12/12 em Brasília (UTC−3)
    expect(as2230 >= gte && as2230 < lt).toBe(true)
    expect(diasCivisInclusivos("2026-12-10", "2026-12-12")).toBe(3)
  })
})
