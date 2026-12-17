import { describe, expect, it } from "vitest"

import { montarPrazoDaEtiqueta, formatarDataBr, validarDataFabricacao } from "@/lib/domain/prazo-da-etiqueta"

describe("prazo da etiqueta RF-211 / #160", () => {
  it("formata ISO em dd/mm/aaaa", () => {
    expect(formatarDataBr("2026-12-10")).toBe("10/12/2026")
  })

  it("monta Fab e Val a partir da fabricação e validadeDias", () => {
    expect(montarPrazoDaEtiqueta({
      dataFabricacao: "2026-12-10",
      validadeDias: 3,
    })).toEqual({
      fabricacao: "10/12/2026",
      validade: "13/12/2026",
      codigoLote: null,
      destaque: "Fab: 10/12/2026 · Val: 13/12/2026",
    })
  })

  it("com lote usa validade e código, sem pedir fabricação", () => {
    expect(montarPrazoDaEtiqueta({
      validadeDoLote: "2026-12-15",
      codigoLote: "OP-42",
    }).destaque).toBe("Val: 15/12/2026 · Lote: OP-42")
  })

  it("com lote de produção mostra fabricação, validade e código do lote", () => {
    expect(montarPrazoDaEtiqueta({
      dataFabricacao: "2026-12-15",
      validadeDoLote: "2026-12-18",
      codigoLote: "OP-20261215-1",
    })).toEqual({
      fabricacao: "15/12/2026",
      validade: "18/12/2026",
      codigoLote: "OP-20261215-1",
      destaque: "Fab: 15/12/2026 · Val: 18/12/2026 · Lote: OP-20261215-1",
    })
  })

  it("valida data de fabricação", () => {
    expect(validarDataFabricacao("2026-12-10", "2026-12-10")).toEqual({ ok: true, data: "2026-12-10" })
    expect(validarDataFabricacao("", "2026-12-10").ok).toBe(false)
    expect(validarDataFabricacao("2024-01-01", "2026-12-10").ok).toBe(false)
    expect(validarDataFabricacao("2027-01-01", "2026-12-10").ok).toBe(false)
  })
})
