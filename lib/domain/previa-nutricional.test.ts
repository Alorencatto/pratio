import { describe, expect, it } from "vitest"

import { compararMacros } from "./previa-nutricional"

describe("prévia nutricional", () => {
  it("mostra o valor atual, o proposto e o que passa a ficar desconhecido", () => {
    const linhas = compararMacros(
      new Map([["calorias", { valor: "100.000", estado: "CONHECIDO", unidade: "KCAL" }]]),
      new Map([
        ["calorias", { valor: "80.000", estado: "CONHECIDO", unidade: "KCAL" }],
        ["proteinas", { valor: null, estado: "DESCONHECIDO", unidade: "G" }],
      ]),
    )
    expect(linhas.find((item) => item.chave === "calorias")).toMatchObject({
      atual: { valor: "100.000" },
      proposto: { valor: "80.000" },
    })
    expect(linhas.find((item) => item.chave === "proteinas")?.proposto).toMatchObject({ estado: "DESCONHECIDO", valor: null })
    expect(linhas.find((item) => item.chave === "sodio")).toEqual({ chave: "sodio", atual: null, proposto: null })
  })
})
