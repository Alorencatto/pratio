import { describe, expect, it } from "vitest"

import { esquemaConfiguracaoDoNegocio, esquemaModulos, esquemaOnboarding } from "./negocio"
import { termosDaMarca } from "@/lib/domain/termos-de-marca"

const onboardingValido = { nomeNegocio: "Doces da Ana", slug: "doces-da-ana", tipoOperacao: "DOCERIA" }

const configuracaoValida = {
  descricao: "",
  email: "",
  telefone: "",
  whatsapp: "",
  corPrimaria: "#16a34a",
  termos: termosDaMarca("DOCERIA", null),
  politicasComerciais: "",
  chavePix: "",
  pixNomeRecebedor: "",
  pixCidadeRecebedor: "",
  horarioCorte: "18:00",
  antecedenciaMinimaHoras: 12,
  aceitaRetirada: true,
  aceitaEntrega: false,
  taxaEntregaPadraoCentavos: 0,
  pedidoMinimoCentavos: 0,
}

function mensagens(resultado: { success: boolean; error?: { issues: { message: string }[] } }): string[] {
  return resultado.success ? [] : (resultado.error?.issues.map((i) => i.message) ?? [])
}

describe("esquemaOnboarding", () => {
  it("aceita dados válidos", () => {
    expect(esquemaOnboarding.safeParse(onboardingValido).success).toBe(true)
  })
  it("normaliza o slug para minúsculas", () => {
    expect(esquemaOnboarding.parse({ ...onboardingValido, slug: " Doces-Ana " }).slug).toBe("doces-ana")
  })
  it("recusa slug reservado com mensagem em português", () => {
    expect(mensagens(esquemaOnboarding.safeParse({ ...onboardingValido, slug: "admin" }))).toEqual([
      "Use de 3 a 40 letras minúsculas, números e hífens. Nomes reservados do sistema não podem ser usados.",
    ])
  })
  it("recusa tipo de operação inválido", () => {
    expect(mensagens(esquemaOnboarding.safeParse({ ...onboardingValido, tipoOperacao: "BUFFET" }))).toContain(
      "Escolha o tipo de operação.",
    )
  })
})

describe("esquemaConfiguracaoDoNegocio", () => {
  it("aceita a configuração padrão", () => {
    expect(esquemaConfiguracaoDoNegocio.safeParse(configuracaoValida).success).toBe(true)
  })
  it("exige pelo menos retirada ou entrega", () => {
    const r = esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, aceitaRetirada: false, aceitaEntrega: false })
    expect(mensagens(r)).toEqual(["Escolha pelo menos uma forma de receber: retirada ou entrega."])
  })
  it("recusa cor de marca sem contraste e cor fora do formato", () => {
    expect(mensagens(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, corPrimaria: "#F0F0F0" }))).toEqual([
      "Essa cor tem pouco contraste com o texto dos botões. Escolha um tom mais escuro ou mais claro.",
    ])
    expect(mensagens(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, corPrimaria: "verde" }))).toContain(
      "Use uma cor no formato #RRGGBB.",
    )
  })
  it("valida horário de corte no formato HH:mm", () => {
    expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, horarioCorte: "25:00" }).success).toBe(false)
    expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, horarioCorte: "" }).success).toBe(true)
  })
  it("aceita telefone com máscara e recusa telefone sem DDD", () => {
    expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, whatsapp: "(11) 99999-0001" }).success).toBe(true)
    expect(mensagens(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, telefone: "9999" }))).toContain(
      "Informe um telefone com DDD, como (11) 99999-0001.",
    )
  })
  it("recusa valores monetários negativos e antecedência fracionada", () => {
    expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, pedidoMinimoCentavos: -1 }).success).toBe(false)
    expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, antecedenciaMinimaHoras: 2.5 }).success).toBe(false)
  })
  it("recusa chave Pix acima de 77 caracteres", () => {
    expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, chavePix: "a".repeat(78) }).success).toBe(false)
  })

  describe("RF-311: Pix estático", () => {
    const mensagemChave = "Informe uma chave Pix válida: CPF, CNPJ, e-mail, telefone com DDD ou chave aleatória."

    it("aceita chave vazia e chaves válidas de cada tipo", () => {
      for (const chavePix of ["", "529.982.247-25", "11.222.333/0001-81", "ana@doces.com", "(11) 99999-0001", "123e4567-e12b-12d1-a456-426655440000"]) {
        expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, chavePix }).success, chavePix).toBe(true)
      }
    })

    it("recusa texto livre e documento com dígito verificador errado, com mensagem em português", () => {
      for (const chavePix of ["chave-secreta-pix-42", "529.982.247-26", "11.222.333/0001-82"]) {
        expect(mensagens(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, chavePix })), chavePix).toContain(mensagemChave)
      }
    })

    it("limita nome (25) e cidade (15) do recebedor ao tamanho do padrão", () => {
      expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, pixNomeRecebedor: "N".repeat(25), pixCidadeRecebedor: "C".repeat(15) }).success).toBe(true)
      expect(mensagens(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, pixNomeRecebedor: "N".repeat(26) }))).toContain(
        "O nome do recebedor pode ter no máximo 25 caracteres (limite do Pix).",
      )
      expect(mensagens(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, pixCidadeRecebedor: "C".repeat(16) }))).toContain(
        "A cidade pode ter no máximo 15 caracteres (limite do Pix).",
      )
    })
  })
})

describe("esquemaModulos", () => {
  it("exige um booleano para cada módulo opcional", () => {
    expect(esquemaModulos.safeParse({ NUTRICAO: true, ENTREGAS: true, ASSINATURAS: false, ESTOQUE: false, FINANCEIRO: true }).success).toBe(true)
    expect(esquemaModulos.safeParse({ NUTRICAO: true }).success).toBe(false)
  })
})

it("valida o CPF ou CNPJ do produtor", () => {
  expect(esquemaConfiguracaoDoNegocio.parse({ ...configuracaoValida, documento: "529.982.247-25" }).documento).toBe("529.982.247-25")
  expect(esquemaConfiguracaoDoNegocio.safeParse({ ...configuracaoValida, documento: "123" }).success).toBe(false)
})
