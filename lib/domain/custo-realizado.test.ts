import { describe, expect, it } from "vitest"

import { calcularCustosRealizados, fechaComTotal } from "./custo-realizado-calculo"
import {
  custoUnitarioDoLote,
  ratearCentavos,
  type LinhaConsumoRealizado,
  type OrdemParaCusto,
} from "./custo-realizado"

function linha(parcial: Partial<LinhaConsumoRealizado> & Pick<LinhaConsumoRealizado, "quantidade" | "custoUnitarioCentavos">): LinhaConsumoRealizado {
  return {
    ordemProducaoId: "ordem-1",
    dataCivil: "2026-12-10",
    insumoId: "farinha",
    tipo: "PRODUCAO",
    custoCadastradoCentavos: 1,
    usouCustoCadastrado: false,
    ...parcial,
  }
}

const ordemBase: OrdemParaCusto = {
  id: "ordem-1",
  data: "2026-12-10",
  rendimentos: [],
  itens: [{
    produtoId: "pao",
    nome: "Pão",
    qtdeProduzida: 10,
    precoVendaCentavos: 1000,
    custoPlanejadoUnitarioCentavos: 200,
    custoMaoDeObraCentavos: 20,
    custoIndiretoCentavos: 10,
    consumoUnitario: [{ insumoId: "farinha", quantidade: 100 }],
  }],
}

describe("#205 custo realizado", () => {
  it("usa o preço recebido do lote e cai no custo cadastrado sem compra", () => {
    const daCompra = custoUnitarioDoLote({
      quantidade: 1000,
      precoTotalCentavos: 800,
      quantidadeRecebida: 1000,
      precoRecebidoCentavos: 500,
    }, 2)
    expect(daCompra.usouCustoCadastrado).toBe(false)
    expect(daCompra.custoUnitarioCentavos.toNumber()).toBe(0.5)

    const cadastrado = custoUnitarioDoLote(null, 2)
    expect(cadastrado.usouCustoCadastrado).toBe(true)
    expect(cadastrado.custoUnitarioCentavos.toNumber()).toBe(2)
  })

  it("duas compras do mesmo insumo geram custos unitários diferentes", () => {
    const barata = custoUnitarioDoLote({
      quantidade: "1000", precoTotalCentavos: 400, quantidadeRecebida: "1000", precoRecebidoCentavos: 400,
    }, 1)
    const cara = custoUnitarioDoLote({
      quantidade: "1000", precoTotalCentavos: 900, quantidadeRecebida: "1000", precoRecebidoCentavos: 900,
    }, 1)
    expect(barata.custoUnitarioCentavos.toNumber()).toBe(0.4)
    expect(cara.custoUnitarioCentavos.toNumber()).toBe(0.9)

    const resultado = calcularCustosRealizados({
      taxaPercent: 0,
      impostoPercent: 0,
      ordens: [ordemBase],
      linhas: [
        linha({ quantidade: 600, custoUnitarioCentavos: barata.custoUnitarioCentavos }),
        linha({ quantidade: 400, custoUnitarioCentavos: cara.custoUnitarioCentavos }),
      ],
    })
    // 600×0,4 + 400×0,9 = 240 + 360 = 600
    expect(resultado.ordens[0]?.custoRealizadoCentavos).toBe(600)
    expect(resultado.ordens[0]?.causas).toContain("PRECO_COMPRA")
    expect(fechaComTotal(
      resultado.somaOrdensCentavos,
      resultado.naoAtribuidoCentavos,
      resultado.totalRealizadoCentavos,
    )).toBe(true)
  })

  it("atribui perda do dia à ordem e deixa saída manual no residual", () => {
    const resultado = calcularCustosRealizados({
      taxaPercent: 0,
      impostoPercent: 0,
      ordens: [ordemBase],
      linhas: [
        linha({ quantidade: 1000, custoUnitarioCentavos: 1 }),
        linha({
          ordemProducaoId: null, tipo: "PERDA", quantidade: 100, custoUnitarioCentavos: 1,
        }),
        linha({
          ordemProducaoId: null, tipo: "SAIDA", quantidade: 50, custoUnitarioCentavos: 1,
        }),
      ],
    })
    expect(resultado.ordens[0]?.custoRealizadoCentavos).toBe(1100)
    expect(resultado.ordens[0]?.perdasCentavos).toBe(100)
    expect(resultado.ordens[0]?.causas).toContain("PERDA")
    expect(resultado.naoAtribuidoCentavos).toBe(50)
    expect(resultado.somaOrdensCentavos + resultado.naoAtribuidoCentavos).toBe(resultado.totalRealizadoCentavos)
  })

  it("sinaliza rendimento e calcula margem realizada com mão de obra e indireto", () => {
    const resultado = calcularCustosRealizados({
      taxaPercent: 0,
      impostoPercent: 0,
      ordens: [{
        ...ordemBase,
        rendimentos: [{ qtdeEsperada: 10, qtdeReal: 8 }],
      }],
      linhas: [linha({ quantidade: 1000, custoUnitarioCentavos: 1 })],
    })
    const produto = resultado.produtos[0]
    expect(resultado.ordens[0]?.causas).toContain("RENDIMENTO")
    expect(produto?.custoRealizadoUnitarioCentavos).toBe(100 + 20 + 10)
    expect(produto?.margemPlanejadaPercent).toBe(80)
    expect(produto?.margemRealizadaPercent).toBe(87)
  })

  it("rateia centavos sem perder o total", () => {
    expect(ratearCentavos(10, [1, 1, 1]).reduce((s, n) => s + n, 0)).toBe(10)
  })
})
