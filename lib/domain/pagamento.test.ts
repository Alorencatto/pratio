import { describe, expect, it } from "vitest"
import { saldoDoPedido, statusPagamentoDoPedido } from "./pagamento"
describe("pagamento de pedido - RF-404", () => {
  it("calcula parcial, quitado, saldo zero e estorno", () => { const p = [{ valorCentavos: 3000, status: "CONFIRMADO" as const }]; expect(statusPagamentoDoPedido(7325, p)).toBe("PARCIAL"); expect(saldoDoPedido(7325, p)).toBe(4325); expect(statusPagamentoDoPedido(7325, [...p, { valorCentavos: 4325, status: "CONFIRMADO" as const }])).toBe("PAGO"); expect(statusPagamentoDoPedido(0, [])).toBe("PAGO"); expect(statusPagamentoDoPedido(7325, [{ valorCentavos: 200, status: "ESTORNADO" }])).toBe("ESTORNADO") })
  it("considera valor pago com pacote (RF-415)", () => {
    expect(statusPagamentoDoPedido(7500, [], 7500)).toBe("PAGO")
    expect(statusPagamentoDoPedido(7500, [{ valorCentavos: 2500, status: "CONFIRMADO" }], 5000)).toBe("PAGO")
    expect(saldoDoPedido(7500, [], 5000)).toBe(2500)
  })
})
