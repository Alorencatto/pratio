import { describe, expect, it } from "vitest"

import { formatarPrecoEmReais, rotuloSituacaoLigacao } from "./formatacao"

describe("formatação do monitor de compras", () => {
  it("mostra o preço do histórico em reais", () => {
    expect(formatarPrecoEmReais(720)).toMatch(/R\$\s?7,20/)
  })

  it("traduz a situação da ligação", () => {
    expect(rotuloSituacaoLigacao("CONFIRMADO")).toBe("Confirmada")
    expect(rotuloSituacaoLigacao("NAO_VENDIDO")).toBe("Não vendido aqui")
    expect(rotuloSituacaoLigacao("PENDENTE")).toBe("Pendente")
  })
})
