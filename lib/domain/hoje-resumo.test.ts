import { describe, expect, it } from "vitest"

import {
  horarioAmigavel,
  primeiroNome,
  resumoDoDia,
  saudacaoDoHorario,
  totalPrecisaDeVoce,
} from "./hoje-resumo"

describe("hoje-resumo", () => {
  it("extrai o primeiro nome", () => {
    expect(primeiroNome("Gabriela Souza")).toBe("Gabriela")
    expect(primeiroNome("  Ana  ")).toBe("Ana")
  })

  it("escolhe a saudação pelo horário no fuso", () => {
    expect(saudacaoDoHorario("America/Sao_Paulo", "Gabriela", new Date("2026-12-05T12:00:00.000Z"))).toBe(
      "Bom dia, Gabriela",
    )
    expect(saudacaoDoHorario("America/Sao_Paulo", "Gabriela", new Date("2026-12-05T18:00:00.000Z"))).toBe(
      "Boa tarde, Gabriela",
    )
    expect(saudacaoDoHorario("America/Sao_Paulo", "Gabriela", new Date("2026-12-05T23:00:00.000Z"))).toBe(
      "Boa noite, Gabriela",
    )
  })

  it("formata horário amigável", () => {
    expect(horarioAmigavel("10:00")).toBe("10h")
    expect(horarioAmigavel("10:30")).toBe("10h30")
    expect(horarioAmigavel(null)).toBeNull()
  })

  it("monta o resumo com e sem janela", () => {
    expect(
      resumoDoDia({
        totalDePedidos: 3,
        pendentes: 1,
        entregas: 3,
        primeiraJanelaInicio: "10:00",
      }),
    ).toBe("3 entregas ou retiradas hoje, a primeira às 10h. Falta confirmar 1 pedido.")

    expect(
      resumoDoDia({
        totalDePedidos: 2,
        pendentes: 0,
        entregas: 2,
        primeiraJanelaInicio: null,
      }),
    ).toBe("2 entregas ou retiradas hoje.")

    expect(resumoDoDia({ totalDePedidos: 0, pendentes: 0, entregas: 0 })).toBe("Nenhum pedido nesta data.")
  })

  it("soma os itens de Precisa de você, incluindo divergências de estoque", () => {
    expect(totalPrecisaDeVoce({ pedidos: 2, nutricao: 1, inflacao: 0, validade: 3, divergencias: 2 })).toBe(8)
  })
})
