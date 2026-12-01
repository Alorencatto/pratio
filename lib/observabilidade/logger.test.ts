import { describe, expect, it } from "vitest"

import { pseudonimizarTenant, sanitizarCamposDeLog } from "./logger"

describe("logger estruturado (#29)", () => {
  it("pseudonimiza tenantId de forma determinística sem expor o ID original", () => {
    const hash1 = pseudonimizarTenant("tenant-abc-123")
    const hash2 = pseudonimizarTenant("tenant-abc-123")
    const outro = pseudonimizarTenant("tenant-xyz-999")
    expect(hash1).toBe(hash2)
    expect(hash1).not.toBe(outro)
    expect(hash1).toHaveLength(12)
    expect(hash1).not.toContain("tenant-abc")
    expect(pseudonimizarTenant(null)).toBeUndefined()
  })

  it("remove chaves sensíveis e mascara e-mails em textos livres", () => {
    const limpo = sanitizarCamposDeLog({
      operacao: "checkout",
      email: "cliente@exemplo.com",
      telefone: "+5511999999999",
      senha: "segredo",
      refreshToken: "abc",
      mensagem: "Falha para joao@teste.com.br no pedido",
      detalhe: { cpf: "12345678900", ok: true },
    })

    expect(limpo.email).toBe("[redigido]")
    expect(limpo.telefone).toBe("[redigido]")
    expect(limpo.senha).toBe("[redigido]")
    expect(limpo.refreshToken).toBe("[redigido]")
    expect(limpo.mensagem).toBe("Falha para [email] no pedido")
    expect((limpo.detalhe as Record<string, unknown>).cpf).toBe("[redigido]")
    expect((limpo.detalhe as Record<string, unknown>).ok).toBe(true)
  })
})
