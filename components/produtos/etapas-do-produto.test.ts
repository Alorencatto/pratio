import { describe, expect, it } from "vitest"
import { etapaSeguinteDoProduto, ehEtapaDoProduto, rotuloDaEtapaDoProduto, rotuloDoContinuarDoProduto } from "./etapas-do-produto"

describe("etapas do produto", () => {
  it("reconhece etapas válidas e rótulos numerados", () => {
    expect(ehEtapaDoProduto("trabalho")).toBe(true)
    expect(ehEtapaDoProduto("outra")).toBe(false)
    expect(rotuloDaEtapaDoProduto("rotulo")).toBe("4. Rótulo")
  })

  it("pula nutrição e rótulo quando indisponíveis", () => {
    expect(etapaSeguinteDoProduto("trabalho", { temNutricao: false, temRotulo: false })).toBe("resumo")
    expect(etapaSeguinteDoProduto("trabalho", { temNutricao: true, temRotulo: false })).toBe("nutricao")
    expect(etapaSeguinteDoProduto("nutricao", { temNutricao: true, temRotulo: true })).toBe("rotulo")
    expect(etapaSeguinteDoProduto("cliente", { temNutricao: true, temRotulo: true })).toBeNull()
  })

  it("monta o rótulo do botão Continuar", () => {
    expect(rotuloDoContinuarDoProduto("resumo")).toBe("Continuar para custo e preço")
  })
})
