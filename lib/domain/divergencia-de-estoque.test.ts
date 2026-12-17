import { describe, expect, it } from "vitest"

import { detalhesDeDivergencia, dividirBaixaNaDivergencia, ehDetalheDivergencia } from "./divergencia-de-estoque"

describe("divergência de estoque na produção (#196)", () => {
  it("baixa toda a produção quando o saldo cobre", () => {
    const divisao = dividirBaixaNaDivergencia("1000", "750")
    expect(divisao.saldoExistente.toString()).toBe("750")
    expect(divisao.faltante.toString()).toBe("0")
  })

  it("separa o saldo existente e a diferença quando falta estoque", () => {
    const divisao = dividirBaixaNaDivergencia("400", "1000")
    expect(divisao.saldoExistente.toString()).toBe("400")
    expect(divisao.faltante.toString()).toBe("600")
  })

  it("nunca usa saldo negativo", () => {
    const divisao = dividirBaixaNaDivergencia("-50", "200")
    expect(divisao.saldoExistente.toString()).toBe("0")
    expect(divisao.faltante.toString()).toBe("200")
  })

  it("reconhece os detalhes estruturados retornados no 409", () => {
    const detalhe = {
      insumoId: "farinha", nome: "Farinha", unidade: "G",
      necessario: "1000.000", saldo: "400.000", faltante: "600.000", exigeValidade: false,
    }
    expect(ehDetalheDivergencia(detalhe)).toBe(true)
    expect(ehDetalheDivergencia({ campo: "nome", mensagem: "Obrigatório" })).toBe(false)
    expect(detalhesDeDivergencia([detalhe, { foo: "bar" }])).toEqual([detalhe])
    expect(detalhesDeDivergencia("não é lista")).toEqual([])
  })
})
