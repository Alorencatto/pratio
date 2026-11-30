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
})

describe("esquemaModulos", () => {
  it("exige um booleano para cada módulo opcional", () => {
    expect(esquemaModulos.safeParse({ NUTRICAO: true, ENTREGAS: true, ASSINATURAS: false, ESTOQUE: false, FINANCEIRO: true }).success).toBe(true)
    expect(esquemaModulos.safeParse({ NUTRICAO: true }).success).toBe(false)
  })
})
