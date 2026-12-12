import { describe, expect, it } from "vitest"
import { descontoEmCentavos, descontoExigeAprovacao, margemDoPedido, subtotalDoPedido, taxasDePagamento, totalDoPedido } from "./pedido"
describe("pedido - RF-401/410", () => {
  const itens = [{ quantidade: 2, precoUnitarioCentavos: 3000 }, { quantidade: 1, precoUnitarioCentavos: 1250 }]
  it("calcula subtotal, desconto, total e limite", () => { const s = subtotalDoPedido(itens); expect(s).toBe(7250); expect(descontoEmCentavos({ tipo: "PERCENTUAL", percent: 10 }, s)).toBe(725); expect(descontoEmCentavos({ tipo: "PERCENTUAL", percent: 10.5 }, s)).toBe(761); expect(totalDoPedido(s, 725, 800)).toBe(7325); expect(descontoExigeAprovacao(725, s, 10)).toBe(false); expect(descontoExigeAprovacao(726, s, 10)).toBe(true); expect(descontoEmCentavos({ tipo: "VALOR", centavos: 8000 }, s)).toBe(7250) })
  it("rejeita pedido vazio e calcula taxas e margem", () => {
    expect(() => subtotalDoPedido([])).toThrow()
    expect(taxasDePagamento([{ metodo: "CARTAO", valorCentavos: 7325 }], { pixPercent: 0, cartaoPercent: 3.5 })).toBe(256)
    expect(margemDoPedido({ total: 7325, taxaEntrega: 800, custo: 3000, taxasDePagamento: 0 })).toBe(3525)
    expect(margemDoPedido({ total: 7325, taxaEntrega: 800, custo: 3000, taxasDePagamento: 256 })).toBe(3269)
    expect(margemDoPedido({ total: 7325, taxaEntrega: 800, custo: 3000, taxasDePagamento: 256, taxasCanalCentavos: 500 })).toBe(2769)
  })
})
