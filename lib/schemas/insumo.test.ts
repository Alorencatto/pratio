import { describe, expect, it } from "vitest"

import { esquemaFiltrosInsumos, esquemaInsumo, esquemaPrecosEmLote } from "./insumo"

const base = {
  nome: "Farinha de trigo",
  tipo: "INGREDIENTE" as const,
  categoriaId: null,
  unidadeEntrada: "KG" as const,
  embalagemQuantidade: 1,
  embalagemPrecoCentavos: 1200,
  fatorCorrecao: 1,
  fatorCoccao: 1,
  ativo: true,
}

describe("esquemaInsumo", () => {
  it("aceita um insumo válido", () => {
    expect(esquemaInsumo.safeParse(base).success).toBe(true)
  })

  it("recusa nome curto e preço zero, com mensagem em português", () => {
    const r = esquemaInsumo.safeParse({ ...base, nome: "a", embalagemPrecoCentavos: 0 })
    expect(r.success).toBe(false)
    if (!r.success) {
      const mensagens = r.error.issues.map((i) => i.message)
      expect(mensagens).toContain("Informe o nome do insumo.")
      expect(mensagens).toContain("Informe o preço da embalagem.")
    }
  })

  it("recusa quantidade zero ou negativa (divisão por zero no custo)", () => {
    expect(esquemaInsumo.safeParse({ ...base, embalagemQuantidade: 0 }).success).toBe(false)
    expect(esquemaInsumo.safeParse({ ...base, embalagemQuantidade: -2 }).success).toBe(false)
  })

  it("aceita até 3 casas decimais e recusa mais", () => {
    expect(esquemaInsumo.safeParse({ ...base, embalagemQuantidade: 0.125 }).success).toBe(true)
    expect(esquemaInsumo.safeParse({ ...base, embalagemQuantidade: 0.1234 }).success).toBe(false)
  })

  it("recusa fator de correção abaixo de 1 (FC < 1 rejeitado, seção 22.7)", () => {
    const r = esquemaInsumo.safeParse({ ...base, fatorCorrecao: 0.9 })
    expect(r.success).toBe(false)
    if (!r.success) expect(r.error.issues[0]?.message).toMatch(/não pode ser menor que 1/)
  })

  it("aceita fator de cocção abaixo de 1 (perda no cozimento)", () => {
    expect(esquemaInsumo.safeParse({ ...base, fatorCoccao: 0.8 }).success).toBe(true)
  })

  it("exige quantidade inteira quando a unidade é UN", () => {
    expect(esquemaInsumo.safeParse({ ...base, unidadeEntrada: "UN", embalagemQuantidade: 2.5 }).success).toBe(false)
    expect(esquemaInsumo.safeParse({ ...base, unidadeEntrada: "UN", embalagemQuantidade: 12 }).success).toBe(true)
  })
})

describe("esquemaPrecosEmLote", () => {
  it("exige ao menos um item e ids únicos", () => {
    expect(esquemaPrecosEmLote.safeParse({ itens: [] }).success).toBe(false)
    expect(
      esquemaPrecosEmLote.safeParse({
        itens: [
          { id: "a", embalagemPrecoCentavos: 100 },
          { id: "a", embalagemPrecoCentavos: 200 },
        ],
      }).success,
    ).toBe(false)
    expect(esquemaPrecosEmLote.safeParse({ itens: [{ id: "a", embalagemPrecoCentavos: 100 }] }).success).toBe(true)
  })
})

describe("esquemaFiltrosInsumos", () => {
  it("converte texto da query string e aplica padrões", () => {
    const f = esquemaFiltrosInsumos.parse({ limite: "20" })
    expect(f).toEqual({ ativo: "true", limite: 20 })
  })

  it("usa o limite padrão de lista (15) quando a query omite limite", () => {
    expect(esquemaFiltrosInsumos.parse({})).toMatchObject({ ativo: "true", limite: 15 })
  })

  it("recusa limite acima de 200", () => {
    expect(esquemaFiltrosInsumos.safeParse({ limite: "500" }).success).toBe(false)
  })
})
