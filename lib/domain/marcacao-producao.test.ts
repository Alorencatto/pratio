import { describe, expect, it } from "vitest"

import { validarQuantidadeMarcada } from "./marcacao-producao"

describe("marcacao-producao", () => {
  it("aceita inteiro dentro do planejado e zero", () => {
    expect(validarQuantidadeMarcada({ quantidade: 0, quantidadePlanejada: 5 })).toEqual({
      ok: true,
      quantidade: 0,
    })
    expect(validarQuantidadeMarcada({ quantidade: 5, quantidadePlanejada: 5 })).toEqual({
      ok: true,
      quantidade: 5,
    })
  })

  it("rejeita negativo, não inteiro e acima sem confirmação", () => {
    expect(validarQuantidadeMarcada({ quantidade: -1, quantidadePlanejada: 5 }).ok).toBe(false)
    expect(validarQuantidadeMarcada({ quantidade: 1.5, quantidadePlanejada: 5 }).ok).toBe(false)
    expect(validarQuantidadeMarcada({ quantidade: "3", quantidadePlanejada: 5 }).ok).toBe(false)
    const acima = validarQuantidadeMarcada({ quantidade: 6, quantidadePlanejada: 5 })
    expect(acima).toEqual({
      ok: false,
      mensagem: "Quantidade acima do planejado. Confirme para salvar.",
    })
  })

  it("aceita acima do planejado com confirmação", () => {
    expect(
      validarQuantidadeMarcada({
        quantidade: 6,
        quantidadePlanejada: 5,
        confirmarAcimaDoPlanejado: true,
      }),
    ).toEqual({ ok: true, quantidade: 6 })
  })
})
