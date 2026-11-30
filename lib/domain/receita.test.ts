import { describe, expect, it } from "vitest"
import { custoDaReceita, custoDoItemDeInsumo, validarSubReceitas } from "@/lib/domain/receita"

describe("receitas RF-201/RF-202/RF-204", () => {
  it("calcula item bruto, líquido e conversão de kg", () => {
    const farinha = { custoPorUnidadeBaseCentavos: 0.5, fatorCorrecao: 1.25, unidadeBase: "G" as const }
    expect(custoDoItemDeInsumo({ quantidade: 500, unidade: "G", quantidadeEhBruta: true }, farinha).custoCentavos).toBe(250)
    expect(custoDoItemDeInsumo({ quantidade: 400, unidade: "G", quantidadeEhBruta: false }, farinha)).toEqual({ custoCentavos: 250, qtdeBrutaBase: 500, qtdeLiquidaBase: 400 })
    expect(custoDoItemDeInsumo({ quantidade: 0.5, unidade: "KG", quantidadeEhBruta: true }, { ...farinha, fatorCorrecao: 1 }).custoCentavos).toBe(250)
  })
  it("calcula rendimento e rejeita bordas", () => {
    expect(custoDaReceita([250, 135, 400], 10, 10)).toEqual({ custoTotalCentavos: 785, rendimentoUtil: 9, custoPorRendimentoCentavos: 785 / 9 })
    expect(() => custoDaReceita([], 0, 0)).toThrow()
    expect(() => custoDaReceita([], 1, 100)).toThrow()
  })
  it("rejeita ciclos, autoreferência e profundidade maior que um", () => {
    expect(() => validarSubReceitas("a", [{ subReceitaId: "a" }], new Map())).toThrow()
    expect(() => validarSubReceitas("a", [{ subReceitaId: "b" }], new Map([["b", [{ subReceitaId: "a" }]]]))).toThrow()
    expect(() => validarSubReceitas("a", [{ subReceitaId: "b" }], new Map([["b", [{ subReceitaId: "c" }]]]))).toThrow()
  })
})
