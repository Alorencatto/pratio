import { describe, expect, it } from "vitest"

import { ehEtapaDaReceita, etapaSeguinteDaReceita, rotuloDoContinuar } from "./etapas-da-receita"

describe("etapasDaReceita", () => {
  it("reconhece etapas válidas", () => {
    expect(ehEtapaDaReceita("trabalho")).toBe(true)
    expect(ehEtapaDaReceita("xyz")).toBe(false)
    expect(ehEtapaDaReceita(null)).toBe(false)
  })

  it("avança identidade → itens → nutrição → custo → preparo", () => {
    expect(etapaSeguinteDaReceita("identidade", true)).toBe("trabalho")
    expect(etapaSeguinteDaReceita("trabalho", true)).toBe("nutricao")
    expect(etapaSeguinteDaReceita("nutricao", true)).toBe("resumo")
    expect(etapaSeguinteDaReceita("resumo", true)).toBe("cliente")
    expect(etapaSeguinteDaReceita("cliente", true)).toBeNull()
  })

  it("pula nutrição quando o módulo não está disponível", () => {
    expect(etapaSeguinteDaReceita("trabalho", false)).toBe("resumo")
  })

  it("rotula o botão de continuar pela próxima etapa", () => {
    expect(rotuloDoContinuar("nutricao")).toBe("Continuar para nutrição")
    expect(rotuloDoContinuar("resumo")).toBe("Continuar para custo")
  })
})
