import { describe, expect, it } from "vitest"

import { loteNutricionalSintetico } from "@/tests/fixtures/importacao-nutricional"
import { prepararImportacaoNutricional } from "./importacao-nutricional"

describe("prepararImportacaoNutricional", () => {
  it("aceita lote sintético com valores conhecidos, traço e desconhecido", () => {
    const lote = prepararImportacaoNutricional(loteNutricionalSintetico)

    expect(lote.alimentos).toHaveLength(1)
    expect(lote.alimentos[0]?.nutrientes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ chave: "calorias", valor: "100.000", estado: "CONHECIDO" }),
        expect.objectContaining({ chave: "vitamina_b12", valor: null, estado: "TRACO" }),
        expect.objectContaining({ chave: "sodio", valor: null, estado: "DESCONHECIDO" }),
      ]),
    )
  })

  it("recusa fonte sem termos verificados antes de qualquer importação", () => {
    expect(() =>
      prepararImportacaoNutricional({
        ...loteNutricionalSintetico,
        fonte: { ...loteNutricionalSintetico.fonte, termosVerificados: false, termosVerificadosEm: null },
      }),
    ).toThrow("A fonte nutricional não tem termos de uso verificados.")
  })

  it("produz dry-run determinístico sem executar escrita", () => {
    const primeira = prepararImportacaoNutricional(loteNutricionalSintetico)
    const segunda = prepararImportacaoNutricional(loteNutricionalSintetico)

    expect(primeira).toEqual(segunda)
    expect(primeira).toMatchObject({
      modo: "DRY_RUN",
      fonte: { codigo: "SINTETICA", versao: "2026-01" },
    })
  })

  it("recusa checksum calculado diferente do checksum declarado", () => {
    expect(() => prepararImportacaoNutricional(loteNutricionalSintetico, { checksumCalculado: "sha256:outro" })).toThrow(
      "O checksum da fonte nutricional não confere.",
    )
  })

  it("recusa códigos de fonte duplicados no mesmo lote", () => {
    expect(() =>
      prepararImportacaoNutricional({
        ...loteNutricionalSintetico,
        alimentos: [...loteNutricionalSintetico.alimentos, { ...loteNutricionalSintetico.alimentos[0] }],
      }),
    ).toThrow("O código da fonte aparece mais de uma vez no lote.")
  })
})
