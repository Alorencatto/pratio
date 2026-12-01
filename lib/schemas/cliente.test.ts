import { describe, expect, it } from "vitest"

import { esquemaAtualizarCliente, esquemaCliente } from "./cliente"

describe("schemas de cliente — RF-701 e RF-703", () => {
  it("normaliza telefone e valida nome/DDD", () => {
    const ok = esquemaCliente.parse({ nome: "Ana Lima", telefone: "(11) 99999-0001" })
    expect(ok.telefone).toBe("+5511999990001")
    expect(ok.aceitaMarketing).toBe(false)
    expect(ok.consentimentoLgpd).toBeUndefined()
    expect(esquemaCliente.safeParse({ nome: "A", telefone: "123" }).success).toBe(false)
  })

  it("valida CEP, UF, documento, e-mail e endereço padrão único", () => {
    const completo = esquemaCliente.parse({
      nome: "Carlos Souza",
      telefone: "11988887777",
      email: "CARLOS@EXEMPLO.COM",
      documento: "123.456.789-01",
      observacoes: "Prefere sem cebola",
      tags: ["VIP", "VIP", "Fit"],
      enderecos: [
        { apelido: "Casa", cep: "01310100", logradouro: "Av. Paulista", numero: "100", bairro: "Bela Vista", cidade: "São Paulo", uf: "sp", padrao: true },
        { apelido: "Trabalho", logradouro: "Rua Augusta", bairro: "Consolação", cidade: "São Paulo", uf: "SP", padrao: false },
      ],
    })
    expect(completo.email).toBe("carlos@exemplo.com")
    expect(completo.documento).toBe("12345678901")
    expect(completo.tags).toEqual(["VIP", "Fit"])
    expect(completo.enderecos?.[0].cep).toBe("01310-100")
    expect(completo.enderecos?.[0].uf).toBe("SP")

    const doisPadroes = esquemaCliente.safeParse({
      nome: "Carlos Souza",
      telefone: "11988887777",
      enderecos: [
        { logradouro: "Rua A", bairro: "Centro", cidade: "SP", uf: "SP", padrao: true },
        { logradouro: "Rua B", bairro: "Centro", cidade: "SP", uf: "SP", padrao: true },
      ],
    })
    expect(doisPadroes.success).toBe(false)

    const ufInvalida = esquemaAtualizarCliente.safeParse({
      nome: "Carlos Souza",
      telefone: "11988887777",
      enderecos: [{ logradouro: "Rua A", bairro: "Centro", cidade: "SP", uf: "ZZ", padrao: true }],
    })
    expect(ufInvalida.success).toBe(false)
  })
})
