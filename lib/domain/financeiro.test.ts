import { expect, it } from "vitest"

import { calcularMargensFinanceiras, totalizarResumoFinanceiro } from "./financeiro"

it("RF-901: totaliza recebimentos parciais sem duplicar o faturamento", () => {
  expect(totalizarResumoFinanceiro([
    { totalCentavos: 1000, pagamentos: [{ valorCentavos: 300 }, { valorCentavos: 100 }] },
    { totalCentavos: 501, pagamentos: [{ valorCentavos: 600 }] },
  ])).toEqual({ faturamentoCentavos: 1501, quantidadePedidos: 2, ticketMedioCentavos: 751, recebidoCentavos: 901, aReceberCentavos: 600 })
  expect(totalizarResumoFinanceiro([]).ticketMedioCentavos).toBe(0)
})

it("RF-902: rateia desconto e taxa sem perder centavos e exclui frete da margem", () => {
  const pedido = {
    totalCentavos: 500, descontoCentavos: 1, taxaEntregaCentavos: 200, custoTotalCentavos: 90,
    pagamentos: [{ metodo: "PIX" as const, valorCentavos: 100 }],
    itens: [
      { produtoId: "a", nomeSnapshot: "A", quantidade: 1, totalCentavos: 101, custoUnitarioCentavos: 30 },
      { produtoId: "b", nomeSnapshot: "B", quantidade: 2, totalCentavos: 200, custoUnitarioCentavos: 30 },
    ],
  }
  const margens = calcularMargensFinanceiras([pedido], { pixPercent: 2, cartaoPercent: 0 }, () => ({ id: "1", numero: 1, dataEntrega: "2026-12-02" }))
  expect(margens.porPedido[0]).toMatchObject({ receitaCentavos: 300, custoCentavos: 90, margemCentavos: 208, margemPercentual: 69.33 })
  expect(margens.porProduto.map((p) => p.receitaCentavos)).toEqual([101, 199])
  expect(margens.porProduto.reduce((total, p) => total + p.margemCentavos, 0)).toBe(208)
})

it("#128: desconta taxas de canal na margem e rateia por item", () => {
  const pedido = {
    totalCentavos: 1000, descontoCentavos: 0, taxaEntregaCentavos: 0, custoTotalCentavos: 200,
    taxasCanalCentavos: 100,
    pagamentos: [{ metodo: "OUTRO" as const, valorCentavos: 1000 }],
    itens: [
      { produtoId: "a", nomeSnapshot: "A", quantidade: 1, totalCentavos: 400, custoUnitarioCentavos: 80 },
      { produtoId: "b", nomeSnapshot: "B", quantidade: 1, totalCentavos: 600, custoUnitarioCentavos: 120 },
    ],
  }
  const margens = calcularMargensFinanceiras([pedido], { pixPercent: 0, cartaoPercent: 0 }, () => ({ id: "1", numero: 1, dataEntrega: "2026-12-12" }))
  expect(margens.porPedido[0]).toMatchObject({ margemCentavos: 700 })
  expect(margens.porProduto.reduce((total, p) => total + p.margemCentavos, 0)).toBe(700)
})
