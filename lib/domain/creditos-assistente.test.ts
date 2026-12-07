import { describe, expect, it } from "vitest"

import {
  centavosDeMicrounidades,
  estadoDosCreditosAssistente,
  limiteEfetivoDeCreditos,
  mesCivilNoFuso,
  pesoDoTipoDeCredito,
  textoCotaEsgotada,
} from "./creditos-assistente"

describe("créditos do assistente (#180)", () => {
  it("define pesos por tipo", () => {
    expect(pesoDoTipoDeCredito("MENSAGEM")).toBe(1)
    expect(pesoDoTipoDeCredito("FOTO_NOTA")).toBe(5)
  })

  it("soma extras ao limite do plano e marca 80%/esgotado", () => {
    expect(limiteEfetivoDeCreditos(300, 50)).toBe(350)
    expect(limiteEfetivoDeCreditos(null, 50)).toBeNull()
    expect(estadoDosCreditosAssistente(240, 300).estado).toBe("QUASE_NO_LIMITE")
    expect(estadoDosCreditosAssistente(300, 300)).toMatchObject({ estado: "ESGOTADO", restantes: 0 })
    expect(estadoDosCreditosAssistente(10, null).estado).toBe("ILIMITADO")
  })

  it("calcula o mês civil no fuso e converte microunidades", () => {
    expect(mesCivilNoFuso(new Date("2026-12-01T02:00:00.000Z"), "America/Sao_Paulo")).toBe("2026-11")
    expect(mesCivilNoFuso(new Date("2026-12-01T03:00:00.000Z"), "America/Sao_Paulo")).toBe("2026-12")
    expect(centavosDeMicrounidades(BigInt(50_000))).toBe(5)
    expect(centavosDeMicrounidades(null)).toBe(0)
  })

  it("monta o texto de esgotamento com link do plano", () => {
    expect(textoCotaEsgotada("https://app.pratio.local/assinatura")).toContain("Confirmar e desfazer")
  })
})
