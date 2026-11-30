import { describe, expect, it } from "vitest"

import { podeEditarCatalogo, podeVerCusto } from "./permissoes"

describe("permissões do catálogo (seção 8.4)", () => {
  it("Dono e Gerente editam e veem custo", () => {
    expect(podeEditarCatalogo("DONO")).toBe(true)
    expect(podeEditarCatalogo("GERENTE")).toBe(true)
    expect(podeVerCusto("DONO")).toBe(true)
    expect(podeVerCusto("GERENTE")).toBe(true)
  })

  it("Cozinha, Atendente e Entregador não veem custo nem editam", () => {
    for (const papel of ["COZINHA", "ATENDENTE", "ENTREGADOR"] as const) {
      expect(podeEditarCatalogo(papel)).toBe(false)
      expect(podeVerCusto(papel)).toBe(false)
    }
  })
})
