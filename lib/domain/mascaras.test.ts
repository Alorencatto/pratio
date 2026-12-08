import { describe, expect, it } from "vitest"

import { mascaraCpfCnpj, mascaraTelefoneBR } from "./mascaras"

describe("máscaras pt-BR", () => {
  it("aplica máscara de telefone fixo e celular", () => {
    expect(mascaraTelefoneBR("")).toBe("")
    expect(mascaraTelefoneBR("11")).toBe("(11")
    expect(mascaraTelefoneBR("11987654321")).toBe("(11) 98765-4321")
    expect(mascaraTelefoneBR("1133334444")).toBe("(11) 3333-4444")
    expect(mascaraTelefoneBR("(11) 98765-4321999")).toBe("(11) 98765-4321")
  })

  it("aplica máscara de CPF até 11 dígitos e CNPJ até 14 dígitos", () => {
    expect(mascaraCpfCnpj("")).toBe("")
    expect(mascaraCpfCnpj("12345678901")).toBe("123.456.789-01")
    expect(mascaraCpfCnpj("12345678000199")).toBe("12.345.678/0001-99")
  })
})
