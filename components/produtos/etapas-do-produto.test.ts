import { describe, expect, it } from "vitest"
import { etapaSeguinteDoProduto, ehEtapaDoProduto, rotuloDaEtapaDoProduto, rotuloDoContinuarDoProduto } from "./etapas-do-produto"

describe("etapas do produto", () => {
  it("reconhece etapas válidas e numera sem pulos conforme as etapas visíveis", () => {
    expect(ehEtapaDoProduto("trabalho")).toBe(true)
    expect(ehEtapaDoProduto("outra")).toBe(false)
    expect(rotuloDaEtapaDoProduto("rotulo")).toBe("4. Rótulo")
    expect(rotuloDaEtapaDoProduto("resumo", { temNutricao: true, temRotulo: false })).toBe("4. Custo e preço")
    expect(rotuloDaEtapaDoProduto("cliente", { temNutricao: true, temRotulo: false })).toBe("5. Cliente")
    expect(rotuloDaEtapaDoProduto("resumo", { temNutricao: false, temRotulo: false })).toBe("3. Custo e preço")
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
