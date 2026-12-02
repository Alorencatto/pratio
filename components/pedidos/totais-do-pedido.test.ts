import { describe, expect, it } from "vitest"

import { calcularTotaisDoPedido } from "./totais-do-pedido"

const bolo = { id: "b", nome: "Bolo", precoVendaCentavos: 9000, ativo: true, custoTotalCentavos: 3500.4 }
const fatia = { id: "f", nome: "Fatia", precoVendaCentavos: 1400, ativo: true, custoTotalCentavos: 500 }

describe("totais do pedido", () => {
  it("soma subtotal, aplica desconto percentual e taxa só na entrega, com custo e margem", () => {
    const t = calcularTotaisDoPedido({
      itens: [{ produtoId: "b", quantidade: 1 }, { produtoId: "f", quantidade: 3 }],
      produtos: [bolo, fatia],
      tipoDesconto: "PERCENTUAL",
      valorDesconto: 10,
      tipoEntrega: "ENTREGA",
      taxaEntrega: 800,
    })
    expect(t).toMatchObject({ subtotal: 13200, desconto: 1320, taxa: 800, total: 12680, custo: 5000 })
    expect(t.margem).toBe(12680 - 800 - 5000)
    expect(t.margemPercent).toBeCloseTo(((12680 - 800 - 5000) / 11880) * 100)
  })

  it("retirada zera a taxa e desconto em valor não passa do subtotal", () => {
    const t = calcularTotaisDoPedido({ itens: [{ produtoId: "f", quantidade: 1 }], produtos: [fatia], tipoDesconto: "VALOR", valorDesconto: 5000, tipoEntrega: "RETIRADA", taxaEntrega: 800 })
    expect(t).toMatchObject({ subtotal: 1400, desconto: 1400, taxa: 0, total: 0 })
  })

  it("sem custo visível não mostra custo nem margem; sem itens tudo zera", () => {
    const t = calcularTotaisDoPedido({ itens: [{ produtoId: "f", quantidade: 2 }], produtos: [{ ...fatia, custoTotalCentavos: null }], tipoDesconto: "VALOR", valorDesconto: 0, tipoEntrega: "RETIRADA", taxaEntrega: 0 })
    expect(t.custo).toBeNull()
    expect(t.margem).toBeNull()
    expect(calcularTotaisDoPedido({ itens: [], produtos: [], tipoDesconto: "VALOR", valorDesconto: 0, tipoEntrega: "RETIRADA", taxaEntrega: 0 }).total).toBe(0)
  })
})
