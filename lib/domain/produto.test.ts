import { describe, expect, it } from "vitest"
import {
  custoDoProduto,
  escopoDeNomeDoProduto,
  produtoDisponivelParaCliente,
  produtoPodeIrAoCardapio,
} from "@/lib/domain/produto"

describe("custo do produto RF-203/RF-204", () => {
  it("separa ingredientes, embalagens e mão de obra", () => {
    expect(custoDoProduto({ itensDeInsumo: [{ tipo: "EMBALAGEM", custoCentavos: 150 }, { tipo: "OUTRO", custoCentavos: 0 }], itensDeReceita: [{ custoCentavos: 78.5 }], tempoPreparoMin: 6, custoHoraMaoDeObraCentavos: 2000, custoIndiretoCentavos: 0 })).toEqual({ custoIngredientes: 78.5, custoEmbalagem: 150, custoMaoDeObra: 200, custoDireto: 428.5, custoIndireto: 0, custoTotal: 428.5 })
  })
})

describe("produto personalizado (#167)", () => {
  it("escopo de nome trata genérico e personalizado", () => {
    expect(escopoDeNomeDoProduto(undefined)).toBeNull()
    expect(escopoDeNomeDoProduto(null)).toBeNull()
    expect(escopoDeNomeDoProduto("cli_1")).toBe("cli_1")
  })

  it("só libera produto personalizado no pedido do mesmo cliente", () => {
    expect(produtoDisponivelParaCliente(null, "cli_a")).toBe(true)
    expect(produtoDisponivelParaCliente(undefined, "cli_a")).toBe(true)
    expect(produtoDisponivelParaCliente("cli_a", "cli_a")).toBe(true)
    expect(produtoDisponivelParaCliente("cli_b", "cli_a")).toBe(false)
  })

  it("bloqueia produto personalizado no cardápio", () => {
    expect(produtoPodeIrAoCardapio(null)).toBe(true)
    expect(produtoPodeIrAoCardapio(undefined)).toBe(true)
    expect(produtoPodeIrAoCardapio("cli_a")).toBe(false)
  })
})
