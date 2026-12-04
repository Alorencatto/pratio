import { describe, expect, it } from "vitest"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import { esquemaFiltrosDePedidos } from "./pedido"

describe("filtros de pedidos", () => {
  it("omite o limite e cai no padrão da lista", () => {
    expect(esquemaFiltrosDePedidos.parse({}).limite).toBe(LIMITE_PADRAO_LISTA)
  })
})
