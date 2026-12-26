import { describe, expect, it } from "vitest"

import {
  compararComprasComFichas,
  custoVigenteEm,
  quantidadeParaLeitura,
} from "@/lib/domain/compras-vs-fichas"

const frango = { insumoId: "frango", nome: "Frango", unidadeBase: "G" }

describe("compras vs fichas (#231)", () => {
  it("10 kg pedidos e 12 kg recebidos: diferença +2 kg e valor recebido", () => {
    const resultado = compararComprasComFichas({
      insumos: [frango],
      pedidos: [{ insumoId: "frango", quantidade: "10000", custoPorUnidadeBaseCentavos: "1.2" }],
      compras: [{ insumoId: "frango", quantidadeRecebida: "12000", precoRecebidoCentavos: 18000 }],
    })
    const linha = resultado.itens[0]
    expect(linha?.quantidadePedida).toBe("10000")
    expect(linha?.quantidadeRecebida).toBe("12000")
    expect(linha?.diferencaQuantidade).toBe("2000")
    expect(linha?.valorFichaCentavos).toBe(12000)
    expect(linha?.valorRecebidoCentavos).toBe(18000)
    expect(linha?.diferencaCentavos).toBe(6000)
    expect(resultado.fichasPediamCentavos).toBe(12000)
    expect(resultado.comprasReceberamCentavos).toBe(18000)
    expect(resultado.diferencaCentavos).toBe(6000)
    expect(quantidadeParaLeitura(linha?.quantidadePedida ?? null, "G")).toEqual({
      quantidade: "10",
      unidade: "kg",
    })
    expect(quantidadeParaLeitura(linha?.quantidadeRecebida ?? null, "G")).toEqual({
      quantidade: "12",
      unidade: "kg",
    })
    expect(quantidadeParaLeitura(linha?.diferencaQuantidade ?? null, "G")).toEqual({
      quantidade: "2",
      unidade: "kg",
    })
  })

  it("insumo só na ficha deixa a compra vazia; só na compra deixa a ficha vazia", () => {
    const resultado = compararComprasComFichas({
      insumos: [
        frango,
        { insumoId: "sal", nome: "Sal", unidadeBase: "G" },
      ],
      pedidos: [{ insumoId: "frango", quantidade: "10000", custoPorUnidadeBaseCentavos: "1" }],
      compras: [{ insumoId: "sal", quantidadeRecebida: "500", precoRecebidoCentavos: 400 }],
    })
    const soFicha = resultado.itens.find((i) => i.insumoId === "frango")
    const soCompra = resultado.itens.find((i) => i.insumoId === "sal")
    expect(soFicha?.quantidadeRecebida).toBeNull()
    expect(soFicha?.valorRecebidoCentavos).toBeNull()
    expect(soFicha?.diferencaQuantidade).toBeNull()
    expect(soCompra?.quantidadePedida).toBeNull()
    expect(soCompra?.valorFichaCentavos).toBeNull()
    expect(soCompra?.diferencaCentavos).toBeNull()
  })

  it("sem estoque o lado da compra fica nulo, nunca zero", () => {
    const resultado = compararComprasComFichas({
      insumos: [frango],
      pedidos: [{ insumoId: "frango", quantidade: "10000", custoPorUnidadeBaseCentavos: "1" }],
      compras: null,
    })
    expect(resultado.comprasReceberamCentavos).toBeNull()
    expect(resultado.diferencaCentavos).toBeNull()
    expect(resultado.itens[0]?.quantidadeRecebida).toBeNull()
    expect(resultado.fichasPediamCentavos).toBe(10000)
  })

  it("ordena pelos maiores desvios em reais", () => {
    const resultado = compararComprasComFichas({
      insumos: [
        { insumoId: "a", nome: "Açúcar", unidadeBase: "G" },
        { insumoId: "b", nome: "Farinha", unidadeBase: "G" },
      ],
      pedidos: [
        { insumoId: "a", quantidade: "1000", custoPorUnidadeBaseCentavos: "1" },
        { insumoId: "b", quantidade: "1000", custoPorUnidadeBaseCentavos: "1" },
      ],
      compras: [
        { insumoId: "a", quantidadeRecebida: "1100", precoRecebidoCentavos: 1100 },
        { insumoId: "b", quantidadeRecebida: "2000", precoRecebidoCentavos: 5000 },
      ],
    })
    expect(resultado.itens.map((i) => i.insumoId)).toEqual(["b", "a"])
  })

  it("usa o custo vigente no momento do pedido, não o posterior", () => {
    const historico = [
      { registradoEm: new Date("2026-12-01T12:00:00Z"), custoPorUnidadeBaseCentavos: "1" },
      { registradoEm: new Date("2026-12-20T12:00:00Z"), custoPorUnidadeBaseCentavos: "3" },
    ]
    expect(custoVigenteEm(historico, new Date("2026-12-10T12:00:00Z"), "9").toString()).toBe("1")
    expect(custoVigenteEm(historico, new Date("2026-12-21T12:00:00Z"), "9").toString()).toBe("3")
  })
})
