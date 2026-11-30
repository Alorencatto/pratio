import { describe, expect, it } from "vitest"

import { custoDeExibicao, custoPorUnidadeBase } from "./insumo"

describe("custoPorUnidadeBase (seção 10.2)", () => {
  it.each([
    // [preço em centavos, quantidade na base, custo esperado em centavos por unidade]
    [1200, 1000, 1.2],
    [1000, 500, 2],
    [1, 3, 0.333333],
    [0, 1000, 0],
    [999_999, 1, 999_999],
  ])("preço %s / qtde %s = %s centavos por unidade", (preco, qtde, esperado) => {
    expect(custoPorUnidadeBase(preco, qtde)).toBeCloseTo(esperado, 6)
  })

  it("arredonda para 6 casas", () => {
    expect(custoPorUnidadeBase(2, 3)).toBe(0.666667)
  })

  it("recusa quantidade zero (divisão por zero)", () => {
    expect(() => custoPorUnidadeBase(1000, 0)).toThrow(/maior que zero/)
  })

  it("recusa preço negativo ou fracionado", () => {
    expect(() => custoPorUnidadeBase(-1, 1000)).toThrow(/centavos/)
    expect(() => custoPorUnidadeBase(10.5, 1000)).toThrow(/centavos/)
  })
})

describe("custoDeExibicao", () => {
  it("mostra gramas como reais por kg", () => {
    // R$ 12,00 por 1 kg = 1,2 centavos por g
    const { valor, rotulo } = custoDeExibicao(1.2, "G")
    expect(rotulo).toBe("kg")
    expect(valor).toBeCloseTo(12, 6)
  })

  it("mostra mililitros como reais por litro", () => {
    const { valor, rotulo } = custoDeExibicao(0.5, "ML")
    expect(rotulo).toBe("L")
    expect(valor).toBeCloseTo(5, 6)
  })

  it("mostra unidades como reais por unidade", () => {
    expect(custoDeExibicao(250, "UN")).toEqual({ valor: 2.5, rotulo: "un" })
  })
})
