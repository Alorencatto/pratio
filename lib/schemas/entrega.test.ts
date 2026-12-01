import { describe, expect, it } from "vitest"

import { esquemaAtualizarEntrega, esquemaFiltrosEntregas } from "./entrega"

describe("schemas de entrega — RF-603", () => {
  it("valida data civil e campos de atualização", () => {
    expect(esquemaFiltrosEntregas.parse({ data: "2026-12-01" }).data).toBe("2026-12-01")
    expect(esquemaFiltrosEntregas.safeParse({ data: "01/12/2026" }).success).toBe(false)
    expect(esquemaAtualizarEntrega.parse({ status: "EM_ROTA" })).toEqual({ status: "EM_ROTA", observacao: undefined })
    expect(esquemaAtualizarEntrega.parse({ observacao: "  Portão azul  " })).toEqual({ status: undefined, observacao: "Portão azul" })
    expect(esquemaAtualizarEntrega.safeParse({}).success).toBe(false)
  })
})
