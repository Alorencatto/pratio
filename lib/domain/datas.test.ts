import { describe, expect, it } from "vitest"
import { daDataDoBanco, ehDataValida, hojeNoFuso, paraDataDoBanco, somarDias } from "./datas"
describe("datas do pedido", () => { it("valida calendário sem parsing local e respeita fuso", () => { expect(ehDataValida("2026-02-29")).toBe(false); expect(ehDataValida("2024-02-29")).toBe(true); expect(hojeNoFuso("America/Sao_Paulo", new Date("2026-12-01T02:30:00Z"))).toBe("2026-11-30"); expect(daDataDoBanco(paraDataDoBanco("2026-11-30"))).toBe("2026-11-30") }) })

it("calcula a validade em dias corridos ao virar o ano", () => {
  expect(somarDias("2026-12-30", 3)).toBe("2027-01-02")
})
