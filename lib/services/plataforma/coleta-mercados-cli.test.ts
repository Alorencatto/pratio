import { describe, expect, it, vi } from "vitest"

import { ORCAMENTO_EXECUCAO_MS } from "@/lib/integrations/mercados/tipos"

vi.mock("@/lib/prisma", () => ({ prisma: { $disconnect: vi.fn() } }))
vi.mock("./coleta-mercados", () => ({ executarColetaDeMercados: vi.fn() }))
vi.mock("./coleta-mercados-direcionada", () => ({ executarColetaDirecionadaDeMercados: vi.fn() }))

import { executarColetaPelaLinhaDeComando, lerArgumentosDaColetaCli } from "./coleta-mercados-cli"

describe("lerArgumentosDaColetaCli", () => {
  it("lê --forcar e --uma-vez", () => {
    expect(lerArgumentosDaColetaCli(["--forcar", "--uma-vez"])).toEqual({
      ajuda: false,
      forcar: true,
      umaVez: true,
      ia: false,
      alimentos: [],
      mercados: [],
    })
  })

  it("lê alimento avulso, --alimento, --mercado e --lista", () => {
    expect(
      lerArgumentosDaColetaCli([
        "farinha",
        "--alimento",
        "açúcar",
        "--mercado",
        "sonda",
        "--mercado",
        "max-atacadista",
        "--mercado",
        "DELTA",
        "--lista",
        "itens.txt",
      ]),
    ).toEqual({
      ajuda: false,
      forcar: false,
      umaVez: false,
      ia: false,
      alimentos: ["farinha", "açúcar"],
      mercados: ["SONDA", "MAX_ATACADISTA", "DELTA"],
      lista: "itens.txt",
    })
  })

  it("lê --ia como opt-in do pipeline assistido", () => {
    expect(lerArgumentosDaColetaCli(["--ia"]).ia).toBe(true)
  })

  it("recusa opção desconhecida ou mercado inválido", () => {
    expect(() => lerArgumentosDaColetaCli(["--desconhecida"])).toThrow("Opção desconhecida")
    expect(() => lerArgumentosDaColetaCli(["--mercado", "INEXISTENTE"])).toThrow("Mercado desconhecido")
  })
})

describe("executarColetaPelaLinhaDeComando", () => {
  it("usa as regras do cron, inclui extras CLI e o orçamento local por padrão", async () => {
    const executar = vi.fn().mockResolvedValue({
      resultados: [{ codigo: "SONDA", acao: "iniciar", produtosLidos: 2, concluida: true }],
      falhas: 0,
    })
    const desconectar = vi.fn().mockResolvedValue(undefined)
    const escrever = vi.fn()

    const codigo = await executarColetaPelaLinhaDeComando([], { executar, desconectar, escrever })

    expect(codigo).toBe(0)
    expect(executar).toHaveBeenCalledWith({
      origem: "cron",
      orcamentoMs: Number.POSITIVE_INFINITY,
      iaAssistida: false,
      incluirExtrasCli: true,
    })
    expect(desconectar).toHaveBeenCalledOnce()
  })

  it("com --forcar inicia como disparo manual e com --uma-vez usa o orçamento do cron", async () => {
    const executar = vi.fn().mockResolvedValue({ resultados: [], falhas: 0 })
    await executarColetaPelaLinhaDeComando(["--forcar", "--uma-vez", "--mercado", "SONDA"], {
      executar,
      desconectar: async () => undefined,
      escrever: () => undefined,
    })
    expect(executar).toHaveBeenCalledWith({
      origem: "manual",
      orcamentoMs: ORCAMENTO_EXECUCAO_MS,
      iaAssistida: false,
      incluirExtrasCli: true,
      mercados: ["SONDA"],
    })
  })

  it("com --ia e texto executa pré-análise IA -> crawler -> pós-processamento IA", async () => {
    const analisarRequisicao = vi.fn().mockResolvedValue({
      alimentos: ["Farinha de trigo"],
      termosBusca: ["farinha de trigo"],
      marcasDesejadas: ["Dona Benta"],
      termosExcluidos: ["farinha láctea"],
      origem: "ia",
      modelo: "openrouter/free",
    })
    const executarDirecionada = vi.fn().mockResolvedValue({
      resultados: [{ codigo: "SONDA", acao: "iniciar", produtosLidos: 3, concluida: true }],
      falhas: 0,
    })
    const escrever = vi.fn()

    const codigo = await executarColetaPelaLinhaDeComando(
      ["farinha de trigo dona benta", "--mercado", "SONDA", "--ia"],
      {
        analisarRequisicao,
        executarDirecionada,
        desconectar: async () => undefined,
        escrever,
      },
    )

    expect(codigo).toBe(0)
    expect(analisarRequisicao).toHaveBeenCalledWith(["farinha de trigo dona benta"])
    expect(executarDirecionada).toHaveBeenCalledWith(
      expect.objectContaining({
        alimentos: ["Farinha de trigo"],
        iaAssistida: true,
        incluirExtrasCli: true,
        mercados: ["SONDA"],
        posProcessarIA: true,
        planoBusca: expect.objectContaining({
          marcasDesejadas: ["Dona Benta"],
          origem: "ia",
        }),
      }),
    )
    expect(escrever).toHaveBeenCalledWith(expect.stringContaining("Pré-análise (ia/openrouter/free)"))
  })

  it("com alimento ou lista sem --ia dispara a coleta direcionada determinística", async () => {
    const executar = vi.fn()
    const executarDirecionada = vi.fn().mockResolvedValue({ resultados: [], falhas: 0 })
    await executarColetaPelaLinhaDeComando(["--alimento", "farinha", "--lista", "itens.txt"], {
      executar,
      executarDirecionada,
      lerLista: async () => "açúcar\nfarinha\n",
      desconectar: async () => undefined,
      escrever: () => undefined,
    })
    expect(executar).not.toHaveBeenCalled()
    expect(executarDirecionada).toHaveBeenCalledWith({
      alimentos: ["farinha", "açúcar"],
      orcamentoMs: Number.POSITIVE_INFINITY,
      iaAssistida: false,
      incluirExtrasCli: true,
    })
  })
})
