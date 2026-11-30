import { describe, expect, it } from "vitest"

import { esquemaCadastro, esquemaLogin, esquemaRedefinirSenha } from "./auth"

const valido = { nomeNegocio: "Doces da Ana", nome: "Ana", email: "  ANA@Exemplo.com ", senha: "senha-segura-123", aceiteTermos: true }

describe("esquemaCadastro", () => {
  it("normaliza o e-mail (trim + minúsculas)", () => {
    expect(esquemaCadastro.parse(valido).email).toBe("ana@exemplo.com")
  })

  it.each([
    ["senha curta", { senha: "abc123" }, "ao menos 10"],
    ["senha sem número", { senha: "somente-letras" }, "um número"],
    ["senha sem letra", { senha: "1234567890" }, "uma letra"],
    ["e-mail inválido", { email: "ana@" }, "e-mail válido"],
    ["termos não aceitos", { aceiteTermos: false }, "aceitar os termos"],
    ["negócio vazio", { nomeNegocio: " " }, "nome do negócio"],
  ])("rejeita %s em português", (_nome, parcial, trecho) => {
    const r = esquemaCadastro.safeParse({ ...valido, ...parcial })
    expect(r.success).toBe(false)
    expect(r.error?.issues.map((i) => i.message).join(" ")).toContain(trecho)
  })
})

describe("esquemaLogin e redefinição", () => {
  it("login exige senha, mas não aplica a política (contas antigas)", () => {
    expect(esquemaLogin.safeParse({ email: "a@b.co", senha: "x" }).success).toBe(true)
    expect(esquemaLogin.safeParse({ email: "a@b.co", senha: "" }).success).toBe(false)
  })

  it("redefinição aplica a política de senha nova", () => {
    expect(esquemaRedefinirSenha.safeParse({ token: "x".repeat(20), senha: "curta1" }).success).toBe(false)
    expect(esquemaRedefinirSenha.safeParse({ token: "x".repeat(20), senha: "senha-nova-segura-1" }).success).toBe(true)
  })
})
