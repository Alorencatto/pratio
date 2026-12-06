import { describe, expect, it } from "vitest"

import {
  PERIODO_MAXIMO_ORDENS_EM_LOTE,
  montarResumoDasOrdensDoPeriodo,
  validarPeriodoParaOrdensEmLote,
  type ResultadoDoDiaNoLote,
} from "./ordens-producao-lote"

describe("ordens-producao-lote", () => {
  it("rejeita período acima de 7 dias", () => {
    expect(() => validarPeriodoParaOrdensEmLote({ de: "2026-12-01", ate: "2026-12-08" })).toThrow(
      `O período para gerar ordens de uma vez não pode passar de ${PERIODO_MAXIMO_ORDENS_EM_LOTE} dias.`,
    )
  })

  it("aceita período de até 7 dias inclusive", () => {
    expect(() => validarPeriodoParaOrdensEmLote({ de: "2026-12-01", ate: "2026-12-07" })).not.toThrow()
  })

  it("monta o resumo com criadas, já existentes, sem produção e falhas", () => {
    const dias: ResultadoDoDiaNoLote[] = [
      { data: "2026-12-01", status: "criada" },
      { data: "2026-12-02", status: "criada" },
      { data: "2026-12-03", status: "ja_existia" },
      { data: "2026-12-04", status: "sem_producao" },
      { data: "2026-12-05", status: "falha", mensagem: "Ficha incompleta" },
    ]

    const resumo = montarResumoDasOrdensDoPeriodo(dias)
    expect(resumo).toEqual({
      criadas: 2,
      jaExistiam: 1,
      semProducao: 1,
      falhas: [{ data: "2026-12-05", mensagem: "Ficha incompleta" }],
      texto: "2 ordens criadas, 1 já existia, 1 dia sem produção. Falhou em 2026-12-05: Ficha incompleta.",
    })
  })

  it("usa plural e singular corretos e omite partes zeradas", () => {
    expect(
      montarResumoDasOrdensDoPeriodo([
        { data: "2026-12-01", status: "criada" },
        { data: "2026-12-02", status: "ja_existia" },
        { data: "2026-12-03", status: "ja_existia" },
      ]).texto,
    ).toBe("1 ordem criada, 2 já existiam.")
  })
})
