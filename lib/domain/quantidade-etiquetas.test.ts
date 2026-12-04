import { expect, it } from "vitest"

import { quantidadeDeEtiquetas } from "./quantidade-etiquetas"

it("usa uma cópia quando a quantidade não é informada e aceita o limite", () => {
  expect(quantidadeDeEtiquetas(null)).toBe(1)
  expect(quantidadeDeEtiquetas("100")).toBe(100)
})

it.each(["", "0", "-1", "1.5", "101", "1e1"])("rejeita a quantidade %j", (valor) => {
  expect(quantidadeDeEtiquetas(valor)).toBeNull()
})
