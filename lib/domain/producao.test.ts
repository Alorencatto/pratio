import { describe, expect, it } from "vitest"
import type { CatalogoDeProducao } from "@/lib/domain/explosao-insumos"
import {
  agregarProducaoPorProdutoEData,
  datasIniciaisDaProducao,
  planejarProducao,
  selecionarPedidosDoPeriodo,
  totalizarPorProduto,
  type PedidoParaProducao,
} from "@/lib/domain/producao"

const periodo = { de: "2026-12-10", ate: "2026-12-12" } as const

function pedido(id: string, status: PedidoParaProducao["status"], dataEntrega: PedidoParaProducao["dataEntrega"], itens: [string, number][]): PedidoParaProducao {
  return { id, status, dataEntrega, itens: itens.map(([produtoId, quantidade]) => ({ produtoId, quantidade })) }
}

describe("filtro inicial da produção", () => {
  it("abre na semana corrente, de segunda a domingo", () => {
    expect(datasIniciaisDaProducao("2026-12-04", {})).toEqual({ de: "2026-11-30", ate: "2026-12-06" })
  })

  it("respeita um dia explícito, como o atalho vindo do Hoje", () => {
    expect(datasIniciaisDaProducao("2026-12-04", { de: "2026-12-04" })).toEqual({ de: "2026-12-04" })
  })
})

describe("seleção de pedidos da produção RF-502", () => {
  const todos: PedidoParaProducao[] = [
    pedido("p-pendente", "PENDENTE", "2026-12-10", [["brigadeiro", 1]]),
    pedido("p-confirmado", "CONFIRMADO", "2026-12-10", [["brigadeiro", 1]]),
    pedido("p-producao", "EM_PRODUCAO", "2026-12-11", [["brigadeiro", 1]]),
    pedido("p-pronto", "PRONTO", "2026-12-12", [["brigadeiro", 1]]),
    pedido("p-saiu", "SAIU_PARA_ENTREGA", "2026-12-11", [["brigadeiro", 1]]),
    pedido("p-entregue", "ENTREGUE", "2026-12-11", [["brigadeiro", 1]]),
    pedido("p-cancelado", "CANCELADO", "2026-12-11", [["brigadeiro", 1]]),
    pedido("p-antes", "CONFIRMADO", "2026-12-09", [["brigadeiro", 1]]),
    pedido("p-depois", "CONFIRMADO", "2026-12-13", [["brigadeiro", 1]]),
  ]

  it("considera CONFIRMADO, EM_PRODUCAO e PRONTO, inclusive nas duas pontas do período", () => {
    expect(selecionarPedidosDoPeriodo(todos, periodo).map((p) => p.id)).toEqual(["p-confirmado", "p-producao", "p-pronto"])
  })

  it("inclui PENDENTE só com opção explícita e nunca inclui CANCELADO", () => {
    expect(selecionarPedidosDoPeriodo(todos, { ...periodo, incluirPendentes: false }).map((p) => p.id)).not.toContain("p-pendente")
    const ids = selecionarPedidosDoPeriodo(todos, { ...periodo, incluirPendentes: true }).map((p) => p.id)
    expect(ids).toContain("p-pendente")
    expect(ids).not.toContain("p-cancelado")
  })

  it("deduplica pelo ID do pedido, mas mantém pedidos distintos de conteúdo igual", () => {
    const original = pedido("p-1", "CONFIRMADO", "2026-12-10", [["brigadeiro", 2]])
    const mesmoConteudo = pedido("p-2", "CONFIRMADO", "2026-12-10", [["brigadeiro", 2]])
    const selecionados = selecionarPedidosDoPeriodo([original, { ...original }, mesmoConteudo], periodo)
    expect(selecionados.map((p) => p.id)).toEqual(["p-1", "p-2"])
    expect(agregarProducaoPorProdutoEData(selecionados)).toEqual([{ produtoId: "brigadeiro", data: "2026-12-10", quantidade: 4 }])
  })

  it("rejeita período inválido ou invertido com mensagens em português", () => {
    expect(() => selecionarPedidosDoPeriodo(todos, { de: "2026-12-12", ate: "2026-12-10" })).toThrow("A data inicial não pode ser posterior à data final.")
    expect(() => selecionarPedidosDoPeriodo(todos, { de: "2026-02-30", ate: "2026-03-01" } as never)).toThrow("Informe datas válidas no formato AAAA-MM-DD.")
    expect(() => selecionarPedidosDoPeriodo(todos, { de: "10/12/2026", ate: "12/12/2026" } as never)).toThrow("Informe datas válidas")
  })

  it("limita o período a 31 dias, contando as duas pontas", () => {
    expect(() => selecionarPedidosDoPeriodo([], { de: "2026-12-01", ate: "2026-12-31" })).not.toThrow()
    expect(() => selecionarPedidosDoPeriodo([], { de: "2026-12-01", ate: "2027-01-01" })).toThrow("O período não pode passar de 31 dias.")
    expect(() => selecionarPedidosDoPeriodo([], { de: "2026-01-01", ate: "2027-01-01" })).toThrow("31 dias")
  })

  it("aceita período de um único dia e lista vazia", () => {
    expect(selecionarPedidosDoPeriodo(todos, { de: "2026-12-11", ate: "2026-12-11" }).map((p) => p.id)).toEqual(["p-producao"])
    expect(selecionarPedidosDoPeriodo([], periodo)).toEqual([])
  })
})

describe("agregação da produção por produto e data RF-502", () => {
  it("soma por produto e data e ordena de forma estável", () => {
    const pedidos = [
      pedido("a", "CONFIRMADO", "2026-12-11", [["torta", 1], ["brigadeiro", 10]]),
      pedido("b", "CONFIRMADO", "2026-12-10", [["brigadeiro", 5]]),
      pedido("c", "PRONTO", "2026-12-11", [["brigadeiro", 3], ["torta", 2]]),
    ]
    const linhas = agregarProducaoPorProdutoEData(pedidos)
    expect(linhas).toEqual([
      { produtoId: "brigadeiro", data: "2026-12-10", quantidade: 5 },
      { produtoId: "brigadeiro", data: "2026-12-11", quantidade: 13 },
      { produtoId: "torta", data: "2026-12-11", quantidade: 3 },
    ])
    expect(totalizarPorProduto(linhas)).toEqual([
      { produtoId: "brigadeiro", quantidade: 18, porData: [{ data: "2026-12-10", quantidade: 5 }, { data: "2026-12-11", quantidade: 13 }] },
      { produtoId: "torta", quantidade: 3, porData: [{ data: "2026-12-11", quantidade: 3 }] },
    ])
  })

  it("não altera a entrada e rejeita quantidades inválidas", () => {
    const entrada = [pedido("a", "CONFIRMADO", "2026-12-10", [["brigadeiro", 2]])]
    const copia = structuredClone(entrada)
    agregarProducaoPorProdutoEData(entrada)
    expect(entrada).toEqual(copia)
    for (const invalida of [0, -1, 1.5, Number.NaN]) {
      expect(() => agregarProducaoPorProdutoEData([pedido("x", "CONFIRMADO", "2026-12-10", [["brigadeiro", invalida]])])).toThrow("pedido x")
    }
  })
})

describe("plano de produção completo RF-502/RF-503", () => {
  const catalogo: CatalogoDeProducao = {
    produtos: new Map([["brigadeiro", { id: "brigadeiro", itens: [{ insumoId: "leite", quantidade: "20", unidade: "G" }, { insumoId: "caixa", quantidade: 1, unidade: "UN" }] }]]),
    receitas: new Map(),
    insumos: new Map([
      ["leite", { id: "leite", unidadeBase: "G", fatorCorrecao: 1 }],
      ["caixa", { id: "caixa", unidadeBase: "UN", fatorCorrecao: 1 }],
    ]),
  }

  it("seleciona, agrega e explode insumos só dos pedidos do período e status válidos", () => {
    const plano = planejarProducao(
      [
        pedido("a", "CONFIRMADO", "2026-12-10", [["brigadeiro", 10]]),
        pedido("a", "CONFIRMADO", "2026-12-10", [["brigadeiro", 10]]),
        pedido("b", "PRONTO", "2026-12-12", [["brigadeiro", 5]]),
        pedido("c", "CANCELADO", "2026-12-11", [["brigadeiro", 100]]),
        pedido("d", "PENDENTE", "2026-12-11", [["brigadeiro", 100]]),
      ],
      periodo,
      catalogo,
    )
    expect(plano.pedidosIds).toEqual(["a", "b"])
    expect(plano.totaisPorProduto).toEqual([
      { produtoId: "brigadeiro", quantidade: 15, porData: [{ data: "2026-12-10", quantidade: 10 }, { data: "2026-12-12", quantidade: 5 }] },
    ])
    expect(plano.necessidades.map((n) => [n.insumoId, n.unidadeBase, n.quantidade.toString()])).toEqual([
      ["caixa", "UN", "15"],
      ["leite", "G", "300"],
    ])
  })

  it("com pendentes explícitos inclui a necessidade deles", () => {
    const plano = planejarProducao([pedido("d", "PENDENTE", "2026-12-11", [["brigadeiro", 100]])], { ...periodo, incluirPendentes: true }, catalogo)
    expect(plano.necessidades.find((n) => n.insumoId === "leite")?.quantidade.toString()).toBe("2000")
  })

  it("não mistura catálogos de dois tenants com produtos de mesmo nome", () => {
    const outro: CatalogoDeProducao = {
      ...catalogo,
      produtos: new Map([["brigadeiro", { id: "brigadeiro", itens: [{ insumoId: "leite", quantidade: "50", unidade: "G" }] }]]),
    }
    const pedidos = [pedido("a", "CONFIRMADO", "2026-12-10", [["brigadeiro", 2]])]
    expect(planejarProducao(pedidos, periodo, catalogo).necessidades.find((n) => n.insumoId === "leite")?.quantidade.toString()).toBe("40")
    expect(planejarProducao(pedidos, periodo, outro).necessidades.find((n) => n.insumoId === "leite")?.quantidade.toString()).toBe("100")
  })

  it("devolve plano vazio quando nenhum pedido se qualifica", () => {
    expect(planejarProducao([pedido("c", "CANCELADO", "2026-12-10", [["brigadeiro", 1]])], periodo, catalogo)).toEqual({
      pedidosIds: [],
      linhas: [],
      totaisPorProduto: [],
      necessidades: [],
    })
  })
})
