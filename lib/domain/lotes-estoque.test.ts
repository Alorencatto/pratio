import { expect, it } from "vitest"
import { alertaDeValidade, alocarBaixa } from "./lotes-estoque"

it("prioriza validade e antiguidade e preserva o saldo quando falta quantidade utilizável", () => {
  const lotes = [
    { id: "sem-data", validade: null, criadoEm: new Date(0), quantidade: "2" },
    { id: "novo", validade: "2026-12-04", criadoEm: new Date(1), quantidade: "1" },
    { id: "antigo", validade: "2026-12-04", criadoEm: new Date(0), quantidade: "1" },
    { id: "vencido", validade: "2026-12-03", criadoEm: new Date(0), quantidade: "9" },
  ]
  expect(alocarBaixa(lotes, "2.5", "2026-12-04")?.map(({ id, quantidade }) => [id, quantidade.toString()]))
    .toEqual([["antigo", "1"], ["novo", "1"], ["sem-data", "0.5"]])
  expect(alocarBaixa(lotes, "5", "2026-12-04")).toBeNull()
})

it("inclui hoje e o sétimo dia na janela de vencimento", () => {
  expect(alertaDeValidade("2026-12-03", "2026-12-04")).toBe("vencidos")
  expect(alertaDeValidade("2026-12-04", "2026-12-04")).toBe("vencendo")
  expect(alertaDeValidade("2026-12-11", "2026-12-04")).toBe("vencendo")
  expect(alertaDeValidade("2026-12-12", "2026-12-04")).toBeNull()
})
