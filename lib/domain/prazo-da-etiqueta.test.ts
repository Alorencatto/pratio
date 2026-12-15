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

  it("com lote usa validade e código; Fab entra quando a data da ordem veio junto (#195)", () => {
    expect(montarPrazoDaEtiqueta({
      validadeDoLote: "2026-12-15",
      codigoLote: "OP-42",
    }).destaque).toBe("Val: 15/12/2026 · Lote: OP-42")
    expect(montarPrazoDaEtiqueta({
      dataFabricacao: "2026-12-12",
      validadeDoLote: "2026-12-15",
      codigoLote: "OP-20261212-1",
    }).destaque).toBe("Fab: 12/12/2026 · Val: 15/12/2026 · Lote: OP-20261212-1")
  })

  it("valida data de fabricação", () => {
    expect(validarDataFabricacao("2026-12-10", "2026-12-10")).toEqual({ ok: true, data: "2026-12-10" })
    expect(validarDataFabricacao("", "2026-12-10").ok).toBe(false)
    expect(validarDataFabricacao("2024-01-01", "2026-12-10").ok).toBe(false)
    expect(validarDataFabricacao("2027-01-01", "2026-12-10").ok).toBe(false)
  })
})
