import { describe, expect, it } from "vitest"

import { atualizacaoManualPermitida, decidirAcaoDaColeta } from "./coleta-mercado"

describe("decidirAcaoDaColeta", () => {
  const agora = new Date("2026-12-21T10:00:00Z")

  it("retoma coleta incompleta no disparo diário", () => {
    expect(decidirAcaoDaColeta({ temColetaEmAndamento: true, ultimaColetaOkEm: agora, agora })).toBe("continuar")
  })

  it("inicia ciclo novo só depois de 7 dias", () => {
    expect(decidirAcaoDaColeta({ temColetaEmAndamento: false, ultimaColetaOkEm: null, agora })).toBe("iniciar")
    expect(
      decidirAcaoDaColeta({
        temColetaEmAndamento: false,
        ultimaColetaOkEm: new Date("2026-12-13T10:00:00Z"),
        agora,
      }),
    ).toBe("iniciar")
    expect(
      decidirAcaoDaColeta({
        temColetaEmAndamento: false,
        ultimaColetaOkEm: new Date("2026-12-18T10:00:00Z"),
        agora,
      }),
    ).toBe("pular")
  })
})

describe("atualizacaoManualPermitida", () => {
  it("limita o disparo manual a uma vez a cada 24 h", () => {
    const agora = new Date("2026-12-21T10:00:00Z")
    expect(atualizacaoManualPermitida(null, agora)).toBe(true)
    expect(atualizacaoManualPermitida(new Date("2026-12-20T09:00:00Z"), agora)).toBe(true)
    expect(atualizacaoManualPermitida(new Date("2026-12-21T09:00:00Z"), agora)).toBe(false)
  })
})
