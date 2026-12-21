import { describe, expect, it } from "vitest"

import { extrairTamanhoDoPacote } from "./tamanho-pacote-mercado"

describe("extrairTamanhoDoPacote", () => {
  it("lê kg, g, litro e unidade no nome", () => {
    expect(extrairTamanhoDoPacote("Arroz Tipo 1 Camil Pacote 5kg")).toMatchObject({
      quantidadeBase: 5000,
      unidadeBase: "G",
    })
    expect(extrairTamanhoDoPacote("Fermento em Pó Químico Nita 2kg")).toMatchObject({
      quantidadeBase: 2000,
      unidadeBase: "G",
    })
    expect(extrairTamanhoDoPacote("Óleo De Soja Liza Pet 900ml")).toMatchObject({
      quantidadeBase: 900,
      unidadeBase: "ML",
    })
    expect(extrairTamanhoDoPacote("Leite Longa Vida Parmalat Integral 1l")).toMatchObject({
      quantidadeBase: 1000,
      unidadeBase: "ML",
    })
  })

  it("devolve nulo quando não há tamanho identificável", () => {
    expect(extrairTamanhoDoPacote("Alface crespa")).toBeNull()
  })
})
