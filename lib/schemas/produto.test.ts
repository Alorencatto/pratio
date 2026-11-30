import { describe, expect, it } from "vitest"
import { esquemaProduto } from "@/lib/schemas/produto"

describe("schema de produto RF-203", () => {
  it("aceita uma composição de item exclusiva", () => {
    expect(esquemaProduto.safeParse({ nome: "Bolo", tipo: "DOCE", categoriaId: null, ativo: true, itens: [{ insumoId: "i", quantidade: 1, unidade: "UN", ordem: 0 }] }).success).toBe(true)
  })
  it("rejeita itens sem origem e preço fora do limite", () => {
    expect(esquemaProduto.safeParse({ nome: "Bolo", tipo: "DOCE", categoriaId: null, ativo: true, itens: [{ quantidade: 1, unidade: "UN", ordem: 0 }] }).success).toBe(false)
    expect(esquemaProduto.safeParse({ nome: "Bolo", tipo: "DOCE", categoriaId: null, precoVendaCentavos: 10_000_001, ativo: true, itens: [{ insumoId: "i", quantidade: 1, unidade: "UN", ordem: 0 }] }).success).toBe(false)
  })
})
