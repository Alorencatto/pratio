import { describe, expect, it } from "vitest"
import {
  corresponderInsumoDaNota,
  normalizarTextoDeCorrespondencia,
} from "./correspondencia-de-insumo"

describe("normalizarTextoDeCorrespondencia", () => {
  it("expande abreviações comuns de cupom", () => {
    expect(normalizarTextoDeCorrespondencia("FILE PEITO FGO KG")).toBe("FILE PEITO FRANGO KG")
  })
})

describe("corresponderInsumoDaNota", () => {
  const insumos = [
    { id: "1", nome: "Farinha de trigo" },
    { id: "2", nome: "Açúcar cristal" },
    { id: "3", nome: "Farinha integral" },
    { id: "4", nome: "Frango" },
  ]

  it("casa por apelido com confiança ALTA", () => {
    const texto = normalizarTextoDeCorrespondencia("FILE PEITO FGO KG")
    const resultado = corresponderInsumoDaNota(
      "FILE PEITO FGO KG",
      insumos,
      [{ textoNormalizado: texto, insumoId: "4" }],
    )
    expect(resultado).toEqual({
      id: "4",
      nome: "Frango",
      confianca: "ALTA",
      origem: "APELIDO",
    })
  })

  it("prefere apelido do fornecedor quando houver escopo", () => {
    const texto = normalizarTextoDeCorrespondencia("FARINHA T1")
    const resultado = corresponderInsumoDaNota(
      "FARINHA T1",
      insumos,
      [
        { textoNormalizado: texto, insumoId: "1", escopoFornecedor: "" },
        { textoNormalizado: texto, insumoId: "3", escopoFornecedor: "forn-a" },
      ],
      "forn-a",
    )
    expect(resultado?.id).toBe("3")
    expect(resultado?.origem).toBe("APELIDO")
  })

  it("usa fuzzy de nome quando não há apelido", () => {
    const resultado = corresponderInsumoDaNota("FARINHA DE TRIGO TIPO 1 1KG", insumos)
    expect(resultado).toMatchObject({ id: "1", nome: "Farinha de trigo", origem: "NOME" })
    expect(resultado?.confianca).toBe("ALTA")
  })

  it("ignora descrição sem correspondência", () => {
    expect(corresponderInsumoDaNota("Refrigerante cola 2L", insumos)).toBeNull()
  })
})
