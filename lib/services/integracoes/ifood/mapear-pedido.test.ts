import { expect, it } from "vitest"

import type { PedidoIfoodDetalhe } from "@/lib/integrations/ifood/cliente-ifood"

import {
  extrairTaxasDoPedidoIfood,
  mapearClienteDoPedidoIfood,
  mapearItensDoPedidoIfood,
  pagamentoOnlineDoPedidoIfood,
  totaisDoPedidoIfood,
} from "./mapear-pedido"

const detalhe: PedidoIfoodDetalhe = {
  id: "order-1",
  createdAt: "2026-12-12T14:00:00.000Z",
  customer: { name: "Ana", phone: { number: "11999990001" } },
  items: [
    { id: "ext-1", name: "Marmita", quantity: 2, unitPrice: 25.5, externalCode: "SKU-1" },
    { id: "ext-2", name: "Suco", quantity: 1, unitPrice: 8 },
  ],
  total: { subTotal: 59, deliveryFee: 5, benefits: 2, orderAmount: 62, additionalFees: 7.4 },
  payments: { prepaid: 62, methods: [{ prepaid: true, value: 62 }] },
  benefits: [{ value: 2, target: "ITEM", sponsorshipValues: [{ name: "IFOOD", value: 2 }] }],
}

it("mapeia itens conhecidos e deixa pendentes os demais", () => {
  const mapa = new Map([["SKU-1", "prod-1"]])
  const { mapeados, pendentes, precos } = mapearItensDoPedidoIfood(detalhe, mapa)
  expect(mapeados).toEqual([{ produtoId: "prod-1", quantidade: 2, observacao: undefined, precoUnitarioCentavos: 2550 }])
  expect(pendentes).toHaveLength(1)
  expect(pendentes[0]?.idItemExterno).toBe("ext-2")
  expect(precos["prod-1"]).toBe(2550)
})

it("extrai totais, taxas e pagamento online", () => {
  expect(totaisDoPedidoIfood(detalhe)).toEqual({
    subtotalCentavos: 5900,
    taxaEntregaCentavos: 500,
    descontoCentavos: 200,
    totalCentavos: 6200,
  })
  expect(extrairTaxasDoPedidoIfood(detalhe).map((t) => t.tipo)).toEqual(["CUPOM_CANAL", "COMISSAO"])
  expect(pagamentoOnlineDoPedidoIfood(detalhe)).toBe(true)
  expect(mapearClienteDoPedidoIfood(detalhe)).toMatchObject({
    telefone: "+5511999990001",
    usarGenerico: false,
  })
})
