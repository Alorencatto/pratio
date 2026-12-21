import { describe, expect, it, vi } from "vitest"

import { buscarTextoPublico, ehUrlInexistente, ErroHttpMercado } from "./http-mercado"

describe("HTTP público dos mercados", () => {
  it("repete 429 e devolve o corpo quando a loja libera", async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(new Response("limite", { status: 429, headers: { "Retry-After": "0" } }))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }))

    await expect(buscarTextoPublico(fetchFn, "https://exemplo.local/produto")).resolves.toBe("ok")
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it("marca 404 como URL inexistente", async () => {
    const fetchFn = vi.fn(async () => new Response("sumiu", { status: 404 }))
    try {
      await buscarTextoPublico(fetchFn, "https://exemplo.local/morta")
      throw new Error("deveria falhar")
    } catch (erro) {
      expect(erro).toBeInstanceOf(ErroHttpMercado)
      expect(ehUrlInexistente(erro)).toBe(true)
    }
  })
})
