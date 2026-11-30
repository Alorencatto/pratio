import { describe, expect, it } from "vitest"

import { termoDaMarca, termosDaMarca } from "./termos-de-marca"

describe("termos da marca", () => {
  it("oferece vocabulário adequado à doceria", () => {
    const termos = termosDaMarca("DOCERIA", null)
    expect(termoDaMarca(termos, "pedido")).toBe("Encomenda")
    expect(termoDaMarca(termos, "pedido", 2)).toBe("Encomendas")
    expect(termoDaMarca(termos, "cardapio")).toBe("Catálogo")
  })

  it("usa apenas personalização completa e válida", () => {
    const termos = termosDaMarca("OUTRO", {
      cardapio: { singular: "Menu", plural: "Menus" },
      produto: { singular: "Item", plural: "Itens" },
      pedido: { singular: "Reserva", plural: "Reservas" },
    })
    expect(termoDaMarca(termos, "pedido", 3)).toBe("Reservas")
    expect(termosDaMarca("OUTRO", { pedido: { singular: "Reserva", plural: "Reservas" } })).toEqual(termosDaMarca("OUTRO", null))
  })
})
