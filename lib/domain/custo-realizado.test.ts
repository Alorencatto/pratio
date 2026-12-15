import { describe, expect, it } from "vitest"
import {
  agregarCustoRealizadoPorOrdem,
  agregarMargemRealizadaPorProduto,
  custoUnitarioDoLote,
  custosFechamComTolerancia,
  somarCustoDasMovimentacoes,
  somarCustosRealizados,
  valorizarConsumo,
} from "./custo-realizado"

describe("custo-realizado (#205)", () => {
  it("custoUnitarioDoLote usa preço recebido quando houver", () => {
    expect(
      custoUnitarioDoLote({
        quantidade: 10,
        precoTotalCentavos: 1000,
        quantidadeRecebida: 10,
        precoRecebidoCentavos: 1200,
      }),
    ).toBe(120)
  })

  it("valorizarConsumo usa lote; senão cadastro", () => {
    const comLote = valorizarConsumo({ quantidade: 2, custoLoteCentavos: 150, custoCadastroCentavos: 100 })
    expect(comLote.usouCadastro).toBe(false)
    expect(comLote.centavos.toNumber()).toBe(300)

    const semLote = valorizarConsumo({ quantidade: 2, custoLoteCentavos: null, custoCadastroCentavos: 100 })
    expect(semLote.usouCadastro).toBe(true)
    expect(semLote.centavos.toNumber()).toBe(200)
  })

  it("mesmo insumo com preços de compra diferentes gera custos distintos por ordem", () => {
    const lotes = new Map<string, number | null>([
      ["lote-barato", 100],
      ["lote-caro", 200],
    ])
    const cadastro = new Map([["insumo-a", 150]])
    const movs = [
      {
        ordemProducaoId: "op-1",
        insumoId: "insumo-a",
        tipo: "PRODUCAO" as const,
        saldoAnterior: 10,
        saldoAtual: 8,
        loteId: "lote-barato",
      },
      {
        ordemProducaoId: "op-2",
        insumoId: "insumo-a",
        tipo: "PRODUCAO" as const,
        saldoAnterior: 8,
        saldoAtual: 6,
        loteId: "lote-caro",
      },
    ]
    const planejado = new Map([
      ["op-1", 300],
      ["op-2", 300],
    ])
    const ordens = agregarCustoRealizadoPorOrdem(movs, lotes, cadastro, planejado)
    const o1 = ordens.find((o) => o.ordemProducaoId === "op-1")!
    const o2 = ordens.find((o) => o.ordemProducaoId === "op-2")!
    expect(o1.custoRealizadoCentavos).toBe(200) // 2 × 100
    expect(o2.custoRealizadoCentavos).toBe(400) // 2 × 200
    expect(o2.causas).toContain("preco_compra")
  })

  it("soma das ordens fecha com CMV real quando só há movimentos de ordem", () => {
    const lotes = new Map<string, number | null>([["l1", 50], ["l2", 80]])
    const cadastro = new Map([["a", 60], ["b", 70]])
    const movs = [
      {
        ordemProducaoId: "op-1",
        insumoId: "a",
        tipo: "PRODUCAO" as const,
        saldoAnterior: 5,
        saldoAtual: 3,
        loteId: "l1",
      },
      {
        ordemProducaoId: "op-1",
        insumoId: "b",
        tipo: "PERDA" as const,
        saldoAnterior: 4,
        saldoAtual: 3,
        loteId: "l2",
      },
      {
        ordemProducaoId: "op-2",
        insumoId: "a",
        tipo: "PRODUCAO" as const,
        saldoAnterior: 3,
        saldoAtual: 1,
        loteId: "l1",
      },
    ]
    const ordens = agregarCustoRealizadoPorOrdem(movs, lotes, cadastro, new Map())
    const somaOrdens = somarCustosRealizados(ordens)
    const cmv = somarCustoDasMovimentacoes(movs, lotes, cadastro)
    expect(custosFechamComTolerancia(somaOrdens, cmv.totalCentavos)).toBe(true)
    expect(ordens.find((o) => o.ordemProducaoId === "op-1")!.causas).toContain("perda")
  })

  it("sinaliza sem_compra quando lote não tem preço", () => {
    const lotes = new Map<string, number | null>([["l-sem", null]])
    const cadastro = new Map([["a", 40]])
    const movs = [
      {
        ordemProducaoId: "op-1",
        insumoId: "a",
        tipo: "PRODUCAO" as const,
        saldoAnterior: 2,
        saldoAtual: 0,
        loteId: "l-sem",
      },
    ]
    const [ordem] = agregarCustoRealizadoPorOrdem(movs, lotes, cadastro, new Map([["op-1", 80]]))
    expect(ordem.usouCustoCadastro).toBe(true)
    expect(ordem.causas).toContain("sem_compra")
    expect(ordem.custoRealizadoCentavos).toBe(80)
  })

  it("agrega margem realizada por produto rateando o custo da ordem", () => {
    const custos = [
      {
        ordemProducaoId: "op-1",
        custoRealizadoCentavos: 1000,
        custoPlanejadoCentavos: 800,
        usouCustoCadastro: false,
        causas: ["preco_compra" as const],
      },
    ]
    const itens = [
      {
        ordemProducaoId: "op-1",
        produtoId: "p1",
        nome: "Marmita A",
        quantidadeProduzida: 10,
        custoPlanejadoUnitarioCentavos: 40,
        precoVendaCentavos: 1000,
      },
      {
        ordemProducaoId: "op-1",
        produtoId: "p2",
        nome: "Marmita B",
        quantidadeProduzida: 10,
        custoPlanejadoUnitarioCentavos: 40,
        precoVendaCentavos: 1000,
      },
    ]
    const porProduto = agregarMargemRealizadaPorProduto(itens, custos, 0, 0)
    expect(porProduto).toHaveLength(2)
    expect(porProduto[0]!.custoRealizadoCentavos + porProduto[1]!.custoRealizadoCentavos).toBe(1000)
    expect(porProduto.every((p) => p.causas.includes("preco_compra"))).toBe(true)
  })
})
