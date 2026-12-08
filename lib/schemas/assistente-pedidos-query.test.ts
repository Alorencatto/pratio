import { describe, expect, it } from "vitest"

import { esquemaQueryPedidos } from "@/lib/schemas/assistente"

describe("esquemaQueryPedidos", () => {
  it("aceita de/ate e ignora data vazia", () => {
    const r = esquemaQueryPedidos.parse({
      de: "2026-12-01",
      ate: "2026-12-07",
      data: "",
      status: "",
      cliente: "",
    })
    expect(r.de).toBe("2026-12-01")
    expect(r.ate).toBe("2026-12-07")
    expect(r.data).toBeUndefined()
    expect(r.status).toBeUndefined()
  })
})
