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
      gateway: false,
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
      gateway: false,
      alimentos: ["farinha", "açúcar"],
      mercados: ["SONDA", "MAX_ATACADISTA", "DELTA"],
      lista: "itens.txt",
    })
  })

  it("lê --ia como opt-in do pipeline assistido", () => {
    expect(lerArgumentosDaColetaCli(["--ia"]).ia).toBe(true)
    expect(lerArgumentosDaColetaCli(["--ia"]).gateway).toBe(false)
  })

  it("lê --gateway como opt-in do mesmo pipeline no Vercel AI Gateway", () => {
    expect(lerArgumentosDaColetaCli(["--gateway"])).toMatchObject({ ia: true, gateway: true })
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
    expect(analisarRequisicao).toHaveBeenCalledWith(
      ["farinha de trigo dona benta"],
      { aoUsar: expect.any(Function) },
    )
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

  it("com --ia registra e resume os tokens de cada chamada por etapa", async () => {
    const registrarUso = vi.fn()
    const escrever = vi.fn()
    const analisarRequisicao = vi.fn(async (_entradas: string[], deps?: { aoUsar?: (uso: object) => void }) => {
      await deps?.aoUsar?.({
        etapa: "PRE_ANALISE",
        provedor: "openrouter",
        modelo: "openrouter/free",
        tokensEntrada: 100,
        tokensSaida: 20,
        custoCentavos: 0,
        latenciaMs: 300,
      })
      return {
        alimentos: ["Farinha de trigo"],
        termosBusca: ["farinha de trigo"],
        marcasDesejadas: [],
        termosExcluidos: [],
        origem: "ia",
        modelo: "openrouter/free",
      }
    })
    const executarDirecionada = vi.fn(async (opcoes: { aoUsarIA?: (uso: object) => void }) => {
      await opcoes.aoUsarIA?.({
        etapa: "EXTRACAO_CRAWLER",
        provedor: "openrouter",
        modelo: "google/gemma-4-26b-a4b-it:free",
        tokensEntrada: 1000,
        tokensSaida: 200,
        custoCentavos: 1,
        latenciaMs: 900,
      })
      return { resultados: [], falhas: 0 }
    })

    const codigo = await executarColetaPelaLinhaDeComando(["farinha", "--ia"], {
      analisarRequisicao: analisarRequisicao as never,
      executarDirecionada: executarDirecionada as never,
      desconectar: async () => undefined,
      escrever,
      registrarUso,
      execucaoId: "exec-cli-1",
    })

    expect(codigo).toBe(0)
    expect(registrarUso).toHaveBeenCalledTimes(2)
    expect(registrarUso).toHaveBeenCalledWith(expect.objectContaining({
      execucaoId: "exec-cli-1",
      origem: "CLI_COLETA",
      etapa: "PRE_ANALISE",
      tokensEntrada: 100,
      tokensSaida: 20,
    }))
    expect(registrarUso).toHaveBeenCalledWith(expect.objectContaining({
      execucaoId: "exec-cli-1",
      origem: "CLI_COLETA",
      etapa: "EXTRACAO_CRAWLER",
      tokensEntrada: 1000,
      tokensSaida: 200,
    }))
    const saida = escrever.mock.calls.map(([texto]) => texto).join("\n")
    expect(saida).toContain("Uso de IA por etapa do pipeline (execução exec-cli-1)")
    expect(saida).toContain("1. Pré-análise (PRE_ANALISE)")
    expect(saida).toContain("120 tokens")
    expect(saida).toContain("2. Extração do crawler (EXTRACAO_CRAWLER)")
    expect(saida).toContain("1.200 tokens")
    expect(saida).toContain("3. Pós-processamento (POS_PROCESSAMENTO)")
    expect(saida).toContain("0 chamada(s)")
    expect(saida).toContain("1.320 tokens")
  })

  it("com --gateway recusa a execução sem chave e não dispara a coleta", async () => {
    const executar = vi.fn()
    const escrever = vi.fn()
    const codigo = await executarColetaPelaLinhaDeComando(["--gateway"], {
      executar,
      env: {},
      desconectar: async () => undefined,
      escrever,
    })
    expect(codigo).toBe(1)
    expect(executar).not.toHaveBeenCalled()
  })

  it("com --gateway passa o ambiente do Vercel AI Gateway ao pipeline", async () => {
    const analisarRequisicao = vi.fn().mockResolvedValue({
      alimentos: ["Farinha de trigo"],
      termosBusca: ["farinha de trigo"],
      marcasDesejadas: [],
      termosExcluidos: [],
      origem: "ia",
      modelo: "google/gemini-2.5-flash-lite",
    })
    const executarDirecionada = vi.fn().mockResolvedValue({ resultados: [], falhas: 0 })
    const codigo = await executarColetaPelaLinhaDeComando(["farinha", "--gateway"], {
      analisarRequisicao,
      executarDirecionada,
      env: { AI_GATEWAY_API_KEY: "gw-teste" },
      desconectar: async () => undefined,
      escrever: () => undefined,
    })
    expect(codigo).toBe(0)
    expect(analisarRequisicao).toHaveBeenCalledWith(
      ["farinha"],
      expect.objectContaining({
        env: expect.objectContaining({
          AI_GATEWAY_API_KEY: "gw-teste",
          IA_MERCADO_PROVEDOR: "gateway",
        }),
      }),
    )
    expect(executarDirecionada).toHaveBeenCalledWith(expect.objectContaining({
      iaAssistida: true,
      envIA: expect.objectContaining({ IA_MERCADO_PROVEDOR: "gateway" }),
    }))
  })
})
