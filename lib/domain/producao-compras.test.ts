import { describe, expect, it } from "vitest"

import {
  atalhoDoPeriodo,
  periodoDoAtalho,
  separarNecessidadesDeCompra,
  tituloCurtoDaProducao,
} from "./producao-compras"

describe("producao-compras", () => {
  it("separa faltantes e cobertos pelo número de embalagens", () => {
    const { faltantes, cobertos } = separarNecessidadesDeCompra([
      { embalagens: 2, categoria: "Secos" },
      { embalagens: 0, categoria: "Frios" },
      { embalagens: 1, categoria: null },
    ])
    expect(faltantes).toHaveLength(2)
    expect(cobertos).toHaveLength(1)
  })

  it("reconhece os atalhos de período", () => {
    expect(atalhoDoPeriodo({ de: "2026-12-05", ate: "2026-12-05" }, "2026-12-05")).toBe("hoje")
    expect(atalhoDoPeriodo({ de: "2026-12-06", ate: "2026-12-06" }, "2026-12-05")).toBe("amanha")
    expect(atalhoDoPeriodo({ de: "2026-11-30", ate: "2026-12-06" }, "2026-12-05")).toBe("semana")
    expect(atalhoDoPeriodo({ de: "2026-12-01", ate: "2026-12-02" }, "2026-12-05")).toBe("personalizado")
  })

  it("monta o período a partir do atalho", () => {
    expect(periodoDoAtalho("hoje", "2026-12-05")).toEqual({ de: "2026-12-05", ate: "2026-12-05" })
    expect(periodoDoAtalho("amanha", "2026-12-05")).toEqual({ de: "2026-12-06", ate: "2026-12-06" })
    expect(periodoDoAtalho("semana", "2026-12-05")).toEqual({ de: "2026-11-30", ate: "2026-12-06" })
  })

  it("monta o título curto", () => {
    expect(
      tituloCurtoDaProducao({ de: "2026-11-30", ate: "2026-12-06" }, "2026-12-05", {
        unidades: 8,
        pedidos: 5,
      }),
    ).toBe("Produção da semana · 8 unidades em 5 pedidos")
    expect(
      tituloCurtoDaProducao({ de: "2026-12-05", ate: "2026-12-05" }, "2026-12-05", {
        unidades: 1,
        pedidos: 1,
      }),
    ).toBe("Produção de hoje · 1 unidade em 1 pedido")
  })
})
