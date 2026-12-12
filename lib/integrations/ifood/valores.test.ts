import { expect, it } from "vitest"

import { reaisParaCentavos } from "./valores"

it("converte reais para centavos com half-up", () => {
  expect(reaisParaCentavos(10.5)).toBe(1050)
  expect(reaisParaCentavos("10,99")).toBe(1099)
  expect(reaisParaCentavos(0.005)).toBe(1)
  expect(reaisParaCentavos(null)).toBe(0)
})
