import { describe, expect, it } from "vitest"

import { podeAcessarProducao, podeEditarCatalogo, podeVerCusto } from "./permissoes"

describe("permissões de produção e compras (D50, ADR 0014)", () => {
  it("Dono, Gerente e Cozinha acessam; Atendente e Entregador não", () => {
    for (const papel of ["DONO", "GERENTE", "COZINHA"] as const) expect(podeAcessarProducao(papel)).toBe(true)
    for (const papel of ["ATENDENTE", "ENTREGADOR"] as const) expect(podeAcessarProducao(papel)).toBe(false)
  })

  it("só Dono e Gerente veem custo na produção; Cozinha não", () => {
    expect(podeVerCusto("COZINHA")).toBe(false)
    expect(podeVerCusto("DONO")).toBe(true)
  })
})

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
