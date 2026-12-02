import { describe, expect, it } from "vitest"

import { serializarCalculoNutricional } from "./calculos-nutricionais"

describe("serializarCalculoNutricional", () => {
  it("expõe porção, cem, estado, faltantes, origem e data sem preencher valores nulos", () => {
    const resultado = serializarCalculoNutricional({
      id: "calculo-1",
      estado: "INCOMPLETO",
      hashEntrada: "hash-1",
      faltantes: ["proteinas"],
      calculadoEm: new Date("2026-12-02T12:00:00.000Z"),
      nutrientes: [
        { nutriente: { chave: "calorias", nome: "Calorias" }, valorPorPorcao: "400", valorPor100: "114.286", estado: "CONHECIDO", unidade: "KCAL" },
        { nutriente: { chave: "proteinas", nome: "Proteínas" }, valorPorPorcao: null, valorPor100: null, estado: "DESCONHECIDO", unidade: "G" },
      ],
    })

    expect(resultado).toEqual({
      id: "calculo-1",
      estado: "INCOMPLETO",
      hashEntrada: "hash-1",
      faltantes: ["proteinas"],
      calculadoEm: "2026-12-02T12:00:00.000Z",
      nutrientes: [
        { chave: "calorias", nome: "Calorias", grupo: null, obrigatorioRotulo: false, valorPorPorcao: "400.000", valorPor100: "114.286", estado: "CONHECIDO", unidade: "KCAL" },
        { chave: "proteinas", nome: "Proteínas", grupo: null, obrigatorioRotulo: false, valorPorPorcao: null, valorPor100: null, estado: "DESCONHECIDO", unidade: "G" },
      ],
      cobertura: { total: 2, conhecidos: 1, desconhecidos: 1, obrigatoriosFaltantes: [] },
    })
  })
})
