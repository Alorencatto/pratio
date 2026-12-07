import { describe, expect, it } from "vitest"
import {
  alertaSaldoBaixo,
  alertaVencimentoEm,
  calcularVencimento,
  podeAbaterPacote,
  produtoElegivelNoPacote,
  saldoUnidades,
  statusDerivadoDoPacote,
  totalItemComAbatimento,
  unidadesAAbater,
  valorApropriadoDoConsumo,
  valorUnitarioBaseCentavos,
} from "./pacote"

describe("pacote · saldo e elegibilidade", () => {
  it("calcula saldo após consumos", () => {
    expect(saldoUnidades(10, [{ unidades: 3 }, { unidades: 2 }])).toBe(5)
    expect(saldoUnidades(10, [{ unidades: 10 }])).toBe(0)
  })

  it("elegibilidade por produto ou categoria", () => {
    const elegiveis = { produtoIds: ["p1"], categoriaIds: ["c1"] }
    expect(produtoElegivelNoPacote({ id: "p1", categoriaId: null }, elegiveis)).toBe(true)
    expect(produtoElegivelNoPacote({ id: "p2", categoriaId: "c1" }, elegiveis)).toBe(true)
    expect(produtoElegivelNoPacote({ id: "p2", categoriaId: "c2" }, elegiveis)).toBe(false)
  })

  it("elegibilidade Todas cobre qualquer produto", () => {
    expect(
      produtoElegivelNoPacote({ id: "qualquer", categoriaId: null }, {
        produtoIds: ["*"],
        categoriaIds: [],
        todosProdutos: true,
      }),
    ).toBe(true)
    expect(
      produtoElegivelNoPacote({ id: "x", categoriaId: "c9" }, {
        produtoIds: [],
        categoriaIds: ["*"],
        todasCategorias: true,
      }),
    ).toBe(true)
  })
})

describe("pacote · apropriação de centavos", () => {
  it("valor unitário base é o quociente inteiro", () => {
    expect(valorUnitarioBaseCentavos(25_000, 10)).toBe(2_500)
    expect(valorUnitarioBaseCentavos(9_999, 10)).toBe(999)
  })

  it("a soma dos consumos fecha exatamente o preço (aceite 3)", () => {
    const preco = 9_999
    const qtde = 10
    let ja = 0
    let soma = 0
    for (let i = 0; i < qtde; i++) {
      const valor = valorApropriadoDoConsumo({
        precoCentavos: preco,
        quantidadeUnidades: qtde,
        unidadesJaConsumidas: ja,
        unidadesAgora: 1,
      })
      soma += valor
      ja += 1
    }
    expect(soma).toBe(preco)
  })

  it("consumo em lote no fim absorve o resto", () => {
    const preco = 9_999
    const primeiros = valorApropriadoDoConsumo({
      precoCentavos: preco,
      quantidadeUnidades: 10,
      unidadesJaConsumidas: 0,
      unidadesAgora: 7,
    })
    const finais = valorApropriadoDoConsumo({
      precoCentavos: preco,
      quantidadeUnidades: 10,
      unidadesJaConsumidas: 7,
      unidadesAgora: 3,
    })
    expect(primeiros + finais).toBe(preco)
  })
})

describe("pacote · status e alertas", () => {
  it("deriva vencido e esgotado", () => {
    expect(
      statusDerivadoDoPacote({ statusGravado: "ATIVO", saldo: 3, venceEm: "2026-01-01", hoje: "2026-01-02" }),
    ).toBe("VENCIDO")
    expect(
      statusDerivadoDoPacote({ statusGravado: "ATIVO", saldo: 0, venceEm: null, hoje: "2026-01-02" }),
    ).toBe("ESGOTADO")
    expect(podeAbaterPacote("VENCIDO", 5)).toBe(false)
    expect(podeAbaterPacote("ATIVO", 5)).toBe(true)
  })

  it("alerta 7 dias antes e saldo baixo", () => {
    expect(alertaVencimentoEm("2026-01-10", "2026-01-03")).toBe(true)
    expect(alertaVencimentoEm("2026-01-20", "2026-01-03")).toBe(false)
    expect(alertaSaldoBaixo(2)).toBe(true)
    expect(alertaSaldoBaixo(3)).toBe(false)
  })

  it("calcula vencimento a partir da validade", () => {
    expect(calcularVencimento("2026-01-01", 60)).toBe("2026-03-02")
    expect(calcularVencimento("2026-01-01", null)).toBeNull()
  })
})

describe("pacote · abatimento no item", () => {
  it("abate o mínimo entre pedido, saldo e solicitado", () => {
    expect(unidadesAAbater(3, 3, 2)).toBe(2)
    expect(unidadesAAbater(5, 3, 10)).toBe(3)
  })

  it("mistura valor do pacote e preço de catálogo (aceite 6)", () => {
    const r = totalItemComAbatimento({
      quantidade: 3,
      precoCatalogoCentavos: 3_000,
      unidadesAbatidas: 2,
      valorApropriadoCentavos: 5_000,
    })
    expect(r.pagoComPacoteCentavos).toBe(5_000)
    expect(r.aPagarCentavos).toBe(3_000)
    expect(r.totalCentavos).toBe(8_000)
  })
})
