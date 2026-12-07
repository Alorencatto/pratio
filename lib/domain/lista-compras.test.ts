import { describe, expect, it } from "vitest"
import { calcularCompraDoInsumo } from "@/lib/domain/lista-compras"

describe("compra por embalagens RF-504 (seção 10.11)", () => {
  it("arredonda para cima em embalagens inteiras e calcula o custo estimado", () => {
    const compra = calcularCompraDoInsumo("320", { quantidade: "1000", precoCentavos: 899 })
    expect(compra.embalagens).toBe(1)
    expect(compra.quantidadeComprada.toString()).toBe("1000")
    expect(compra.custoEstimadoCentavos).toBe(899)
    expect(calcularCompraDoInsumo("1000.001", { quantidade: 500, precoCentavos: 350 })).toMatchObject({ embalagens: 3, custoEstimadoCentavos: 1050 })
  })

  it("não compra embalagem extra quando a necessidade é múltipla exata", () => {
    expect(calcularCompraDoInsumo("1000", { quantidade: "250", precoCentavos: 100 })).toMatchObject({ embalagens: 4, custoEstimadoCentavos: 400 })
    expect(calcularCompraDoInsumo("0.3", { quantidade: "0.1", precoCentavos: 10 }).embalagens).toBe(3)
  })

  it("necessidade zero não gera compra", () => {
    expect(calcularCompraDoInsumo(0, { quantidade: 1000, precoCentavos: 899 })).toMatchObject({ embalagens: 0, custoEstimadoCentavos: 0 })
  })

  it("rejeita entradas inválidas em português", () => {
    expect(() => calcularCompraDoInsumo(-1, { quantidade: 1000, precoCentavos: 100 })).toThrow("A necessidade do insumo não pode ser negativa.")
    expect(() => calcularCompraDoInsumo(10, { quantidade: 0, precoCentavos: 100 })).toThrow("A quantidade da embalagem precisa ser maior que zero.")
    expect(() => calcularCompraDoInsumo(10, { quantidade: 100, precoCentavos: 10.5 })).toThrow("preço da embalagem")
    expect(() => calcularCompraDoInsumo(10, { quantidade: 100, precoCentavos: -1 })).toThrow("preço da embalagem")
    expect(() => calcularCompraDoInsumo("abc", { quantidade: 100, precoCentavos: 1 })).toThrow("A necessidade do insumo precisa ser um número válido.")
  })
})

it("repõe o mínimo mesmo sem demanda", () => {
  const compra = calcularCompraDoInsumo(0, { quantidade: 500, precoCentavos: 200 }, 200, 900)
  expect(compra.quantidadeAComprar.toString()).toBe("700")
  expect(compra.embalagens).toBe(2)
})


it("atribui embalagens à produção primeiro e o restante à reposição", () => {
  const embalagem = { quantidade: 10, precoCentavos: 125 }
  expect(calcularCompraDoInsumo(0, { quantidade: 1, precoCentavos: 250 }, 1, 50)).toMatchObject({ motivo: "reposicao_minimo", embalagens: 49, custoProducaoCentavos: 0, custoReposicaoCentavos: 12250 })
  expect(calcularCompraDoInsumo(12, embalagem, 0, 9)).toMatchObject({ motivo: "producao_e_reposicao", embalagens: 3, custoProducaoCentavos: 250, custoReposicaoCentavos: 125 })
  expect(calcularCompraDoInsumo(5, embalagem, 0, 3)).toMatchObject({ motivo: "producao_e_reposicao", custoProducaoCentavos: 125, custoReposicaoCentavos: 0 })
  expect(calcularCompraDoInsumo(5, embalagem, 0, 0)).toMatchObject({ motivo: "producao", custoProducaoCentavos: 125, custoReposicaoCentavos: 0 })
  expect(calcularCompraDoInsumo(5, embalagem, 10, 3)).toMatchObject({ motivo: null, custoProducaoCentavos: 0, custoReposicaoCentavos: 0 })
})
