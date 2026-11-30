import { describe, expect, it } from "vitest"
import { datasDoPeriodo, dataAplicavel, horaLocalParaInstante, prazoLimite, podePublicar } from "./cardapio"

describe("regras de cardápio", () => {
  it("enumera períodos e limita o intervalo operacional a 31 dias", () => {
    expect(datasDoPeriodo("2026-12-01", "2026-12-03")).toEqual(["2026-12-01", "2026-12-02", "2026-12-03"])
    expect(datasDoPeriodo("2026-12-01", "2027-01-15")).toHaveLength(31)
  })
  it("aplica itens gerais e específicos somente à data correta", () => {
    expect(dataAplicavel(null, "2026-12-01")).toBe(true)
    expect(dataAplicavel(new Date("2026-12-02T00:00:00Z"), "2026-12-02")).toBe(true)
    expect(dataAplicavel(new Date("2026-12-02T00:00:00Z"), "2026-12-03")).toBe(false)
  })
  it("interpreta horário local no fuso do negócio e escolhe o corte mais cedo", () => {
    expect(horaLocalParaInstante("2026-12-01T18:00", "America/Sao_Paulo").toISOString()).toBe("2026-12-01T21:00:00.000Z")
    expect(prazoLimite("2026-12-02", { timezone: "America/Sao_Paulo", horarioCorte: "18:00", antecedenciaMinimaHoras: 12 }, { corteEm: null }).toISOString()).toBe("2026-12-01T15:00:00.000Z")
  })
  it("só publica com período futuro de tamanho permitido e ao menos um item", () => {
    expect(podePublicar("DIA", 1, "2026-12-01", "2026-12-01", "America/Sao_Paulo", new Date("2026-11-30T12:00:00Z"))).toBe(true)
    expect(podePublicar("DIA", 0, "2026-12-01", "2026-12-01", "America/Sao_Paulo")).toBe(false)
    expect(podePublicar("SEMANA", 1, "2026-12-01", "2026-12-10", "America/Sao_Paulo", new Date("2026-11-30T12:00:00Z"))).toBe(false)
  })
})
