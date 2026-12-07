import { describe, expect, it } from "vitest"
import { calcularCompraDoInsumo, calcularMotivoDaCompra } from "@/lib/domain/lista-compras"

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

describe("motivo da compra #140 (RF-503/504)", () => {
  it("compra só para produção quando não há mínimo a repor", () => {
    const compra = calcularCompraDoInsumo(500, { quantidade: 100, precoCentavos: 50 }, 100, 0)
    expect(compra.quantidadeAComprar.toString()).toBe("400")
    expect(compra.embalagens).toBe(4)
  })

  it("compra para produção e reposição quando há ambos", () => {
    // demanda 500, saldo 100, mínimo 200
    // falta = 500 + 200 - 100 = 600
    const compra = calcularCompraDoInsumo(500, { quantidade: 100, precoCentavos: 50 }, 100, 200)
    expect(compra.quantidadeAComprar.toString()).toBe("600")
    expect(compra.embalagens).toBe(6)
  })

  it("compra só para reposição quando não há demanda", () => {
    // demanda 0, saldo 1, mínimo 50
    // falta = 0 + 50 - 1 = 49
    const compra = calcularCompraDoInsumo(0, { quantidade: 10, precoCentavos: 25 }, 1, 50)
    expect(compra.quantidadeAComprar.toString()).toBe("49")
    expect(compra.embalagens).toBe(5)
  })
})

describe("calcularMotivoDaCompra #140", () => {
  it("retorna 'producao' quando não há reposição do mínimo", () => {
    const { motivo, quantidadeDaProducao, quantidadeDaReposicao } = calcularMotivoDaCompra(500, 100, 0, false)
    expect(motivo).toBe("producao")
    expect(quantidadeDaProducao).toBe("400")
    expect(quantidadeDaReposicao).toBe("0")
  })

  it("retorna 'reposicao_minimo' quando só há reposição", () => {
    const { motivo, quantidadeDaProducao, quantidadeDaReposicao } = calcularMotivoDaCompra(0, 1, 50, true)
    expect(motivo).toBe("reposicao_minimo")
    expect(quantidadeDaProducao).toBe("0")
    expect(quantidadeDaReposicao).toBe("49")
  })

  it("retorna 'producao_e_reposicao' quando há ambos", () => {
    const { motivo, quantidadeDaProducao, quantidadeDaReposicao } = calcularMotivoDaCompra(500, 100, 200, false)
    expect(motivo).toBe("producao_e_reposicao")
    expect(quantidadeDaProducao).toBe("400")
    expect(quantidadeDaReposicao).toBe("100")
  })
})
