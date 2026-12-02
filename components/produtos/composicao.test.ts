import { describe, expect, it } from "vitest"

import { criarItemDeComposicao, formatarQuantidade, removerItem, unidadeAoEscolher, unidadesCompativeis } from "./composicao"

const farinha = { id: "i1", nome: "Farinha", tipo: "INSUMO", unidade: "G" as const }
const leite = { id: "i2", nome: "Leite", tipo: "INSUMO", unidade: "ML" as const }
const massa = { id: "r1", nome: "Massa base", tipo: "RECEITA", unidade: "G" as const }

describe("composição do produto", () => {
  it("regressão: 0,2 KG de um insumo em gramas continua 0,2 KG (não vira 0,2 G)", () => {
    expect(criarItemDeComposicao(farinha, 0.2, "KG", 0)).toEqual({
      insumoId: "i1",
      receitaId: null,
      quantidade: 0.2,
      unidade: "KG",
      ordem: 0,
    })
  })

  it("guarda L em um insumo de base ML e liga receita por receitaId", () => {
    expect(criarItemDeComposicao(leite, 1.5, "L", 2)?.unidade).toBe("L")
    expect(criarItemDeComposicao(massa, 300, "G", 1)).toMatchObject({ insumoId: null, receitaId: "r1" })
  })

  it("recusa unidade de outra grandeza, quantidade zero e opção ausente", () => {
    expect(criarItemDeComposicao(farinha, 1, "L", 0)).toBeNull()
    expect(criarItemDeComposicao(farinha, 0, "G", 0)).toBeNull()
    expect(criarItemDeComposicao(undefined, 1, "G", 0)).toBeNull()
  })

  it("oferece só unidades compatíveis e volta à unidade base ao escolher outro item", () => {
    expect(unidadesCompativeis("G")).toEqual(["G", "KG"])
    expect(unidadesCompativeis("L")).toEqual(["ML", "L"])
    expect(unidadesCompativeis("UN")).toEqual(["UN"])
    expect(unidadeAoEscolher(farinha, "KG")).toBe("G")
    expect(unidadeAoEscolher(leite, "KG")).toBe("ML")
  })

  it("renumera a ordem ao remover", () => {
    const itens = [{ ordem: 0, n: "a" }, { ordem: 1, n: "b" }, { ordem: 2, n: "c" }]
    expect(removerItem(itens, 1)).toEqual([{ ordem: 0, n: "a" }, { ordem: 1, n: "c" }])
  })

  it("formata quantidade no padrão brasileiro", () => {
    expect(formatarQuantidade(0.15)).toBe("0,15")
    expect(formatarQuantidade(1580)).toBe("1.580")
  })
})
