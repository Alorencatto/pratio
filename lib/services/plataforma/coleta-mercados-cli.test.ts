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
    })
  })

  it("lê alimento avulso, --alimento e --lista", () => {
    expect(lerArgumentosDaColetaCli(["farinha", "--alimento", "açúcar", "--lista", "itens.txt"])).toEqual({
      ajuda: false,
      forcar: false,
      umaVez: false,
      ia: false,
      alimentos: ["farinha", "açúcar"],
      lista: "itens.txt",
    })
  })

  it("lê --ia como opt-in da leitura assistida", () => {
    expect(lerArgumentosDaColetaCli(["--ia"]).ia).toBe(true)
  })

  it("recusa opção desconhecida", () => {
    expect(() => lerArgumentosDaColetaCli(["--mercado"])).toThrow("Opção desconhecida")
  })
})

describe("executarColetaPelaLinhaDeComando", () => {
  it("usa as regras do cron e o orçamento local por padrão", async () => {
    const executar = vi.fn().mockResolvedValue({
      resultados: [{ codigo: "SAO_VICENTE", acao: "iniciar", produtosLidos: 2, concluida: true }],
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
    })
    expect(desconectar).toHaveBeenCalledOnce()
  })

  it("com --forcar inicia como disparo manual e com --uma-vez usa o orçamento do cron", async () => {
    const executar = vi.fn().mockResolvedValue({ resultados: [], falhas: 0 })
    await executarColetaPelaLinhaDeComando(["--forcar", "--uma-vez"], {
      executar,
      desconectar: async () => undefined,
      escrever: () => undefined,
    })
    expect(executar).toHaveBeenCalledWith({
      origem: "manual",
      orcamentoMs: ORCAMENTO_EXECUCAO_MS,
      iaAssistida: false,
    })
  })

  it("com --ia liga a leitura assistida somente nessa execução", async () => {
    const executar = vi.fn().mockResolvedValue({ resultados: [], falhas: 0 })
    await executarColetaPelaLinhaDeComando(["--ia"], {
      executar,
      desconectar: async () => undefined,
      escrever: () => undefined,
    })
    expect(executar).toHaveBeenCalledWith(expect.objectContaining({ iaAssistida: true }))
  })

  it("com alimento ou lista dispara a coleta direcionada", async () => {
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
    })
  })
})
