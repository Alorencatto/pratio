import { describe, expect, it } from "vitest"
import { ehEtapaDoEstoque, etapaSeguinteDoEstoque, rotuloDaEtapa, rotuloDoContinuar } from "./etapas-do-estoque"

describe("jornada de estoque", () => {
  it("numera as abas na ordem da operação", () => {
    expect(["identidade", "trabalho", "resumo", "cliente"].filter(ehEtapaDoEstoque).map(rotuloDaEtapa))
      .toEqual(["1. Item", "2. Movimentação", "3. Histórico", "4. Compras registradas"])
    expect(etapaSeguinteDoEstoque("identidade", true)).toBe("trabalho")
    expect(etapaSeguinteDoEstoque("trabalho", false)).toBe("resumo")
    expect(rotuloDoContinuar("resumo")).toBe("Continuar para histórico")
  })

  it("só oferece compras quando a aba está disponível", () => {
    expect(etapaSeguinteDoEstoque("resumo", true)).toBe("cliente")
    expect(etapaSeguinteDoEstoque("resumo", false)).toBeNull()
    expect(etapaSeguinteDoEstoque("cliente", true)).toBeNull()
    expect(ehEtapaDoEstoque("inexistente")).toBe(false)
  })
})
