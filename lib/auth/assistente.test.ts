import { afterEach, describe, expect, it } from "vitest"

import {
  HEADER_SEGREDO,
  exigirSegredoDoAssistente,
  mensagemVinculoAusente,
  parseCanalQuery,
} from "@/lib/auth/assistente"
import { reiniciarEnvParaTestes } from "@/lib/config/env"
import { ErroDeNegocio } from "@/lib/http/erros"

describe("auth do assistente", () => {
  afterEach(() => {
    reiniciarEnvParaTestes()
    delete process.env.PRATIO_ASSISTENTE_SEGREDO
  })

  it("recusa segredo ausente ou inválido com SEGREDO_INVALIDO", () => {
    process.env.PRATIO_ASSISTENTE_SEGREDO = "segredo-assistente-de-teste-com-32chars"
    reiniciarEnvParaTestes()
    const request = new Request("http://localhost/api/assistente/v1/hoje", {
      headers: { [HEADER_SEGREDO]: "outro" },
    })
    expect(() => exigirSegredoDoAssistente(request)).toThrow(ErroDeNegocio)
    try {
      exigirSegredoDoAssistente(request)
    } catch (erro) {
      expect(erro).toMatchObject({ status: 401, code: "SEGREDO_INVALIDO" })
    }
  })

  it("aceita segredo em comparação de tamanho igual", () => {
    process.env.PRATIO_ASSISTENTE_SEGREDO = "segredo-assistente-de-teste-com-32chars"
    reiniciarEnvParaTestes()
    const request = new Request("http://localhost/api/assistente/v1/hoje", {
      headers: { [HEADER_SEGREDO]: "segredo-assistente-de-teste-com-32chars" },
    })
    expect(() => exigirSegredoDoAssistente(request)).not.toThrow()
  })

  it("normaliza canal da query", () => {
    expect(parseCanalQuery("telegram")).toBe("TELEGRAM")
    expect(parseCanalQuery("whatsapp")).toBe("WHATSAPP")
    expect(() => parseCanalQuery("slack")).toThrow(/canal válido/)
  })

  it("orienta o vínculo conforme o canal", () => {
    expect(mensagemVinculoAusente("TELEGRAM")).toMatch(/\/start/)
    expect(mensagemVinculoAusente("WHATSAPP")).toMatch(/código de 6 dígitos/)
    expect(mensagemVinculoAusente("WHATSAPP")).not.toMatch(/\/start/)
  })
})
