import { describe, expect, it } from "vitest"

import { formatarTelefoneBR, normalizarTelefoneBR } from "./telefone"

describe("normalizarTelefoneBR", () => {
  it.each([
    ["(11) 99999-0001", "+5511999990001"],
    ["11 99999 0001", "+5511999990001"],
    ["+55 11 99999-0001", "+5511999990001"],
    ["5511999990001", "+5511999990001"],
    ["011999990001", "+5511999990001"],
    ["(11) 3333-4444", "+551133334444"],
    ["55 99999-0001", "+5555999990001"], // DDD 55 é válido
  ])("normaliza %s", (entrada, esperado) => {
    expect(normalizarTelefoneBR(entrada)).toBe(esperado)
  })

  it.each([
    ["", "vazio"],
    ["999990001", "sem DDD"],
    ["(10) 99999-0001", "DDD inexistente"],
    ["(11) 89999-0001", "celular sem o 9"],
    ["(11) 99999-00011", "dígitos demais"],
    ["abc", "sem números"],
  ])("recusa %s (%s)", (entrada) => {
    expect(normalizarTelefoneBR(entrada)).toBeNull()
  })
})

describe("formatarTelefoneBR", () => {
  it.each([
    ["+5511999990001", "(11) 99999-0001"],
    ["+551133334444", "(11) 3333-4444"],
    [null, ""],
    [undefined, ""],
  ])("exibe %s como %s", (entrada, esperado) => {
    expect(formatarTelefoneBR(entrada)).toBe(esperado)
  })

  it("round-trip: o que é normalizado volta legível", () => {
    const e164 = normalizarTelefoneBR("(21) 98888-7777")
    expect(formatarTelefoneBR(e164)).toBe("(21) 98888-7777")
  })
})
