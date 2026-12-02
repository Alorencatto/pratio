import { expect, it } from "vitest"
import { calcularSinal, percentualDeSinal } from "./sinal-do-pedido"

it("RF-413 herda o padrão, respeita zero explícito e arredonda meio centavo para cima", () => {
  expect(percentualDeSinal("ENCOMENDA", null, 30)).toBe(30)
  expect(percentualDeSinal("ENCOMENDA", 0, 30)).toBe(0)
  expect(percentualDeSinal("SEMANA", null, 30)).toBe(0)
  expect(calcularSinal(1005, 50)).toBe(503)
  expect(calcularSinal(1005, 0)).toBe(0)
})
