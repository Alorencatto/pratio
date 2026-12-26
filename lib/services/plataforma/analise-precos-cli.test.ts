import { describe, expect, it, vi } from "vitest"
vi.mock("@/lib/prisma", () => ({ prisma: { $disconnect: vi.fn() } }))
import { executarAnalisePrecosCli, lerArgumentosDaAnaliseCli } from "./analise-precos-cli"

describe("análise CLI", () => {
  it("gera relatório com sugestão, preços e data sem chamar IA", async () => {
    const escrever = vi.fn()
    const analisar = vi.fn()
    const codigo = await executarAnalisePrecosCli(["arroz"], { escrever, analisar, desconectar: async () => {}, listar: async () => [{ id: "1", nome: "Arroz 5kg", mercado: "Loja", precoCentavos: 2500, url: "https://exemplo.com", tamanhoTexto: null, coletadoEm: new Date("2026-12-21T12:00:00Z") }] })
    expect(codigo).toBe(0)
    expect(analisar).not.toHaveBeenCalled()
    expect(escrever.mock.calls[0]?.[0]).toContain("R$ 5,00/kg")
    expect(escrever.mock.calls[0]?.[0]).toContain("2026-12-21T12:00:00.000Z")
  })
  it("usa IA opcional e preserva os dados originais na saída", async () => {
    const escrever = vi.fn()
    const analisar = vi.fn().mockResolvedValue({ alimentos: ["arroz"], termosBusca: ["arroz"], marcasDesejadas: [], termosExcluidos: [], origem: "ia" })
    const filtrar = vi.fn().mockImplementation(async (_plano, ofertas) => ({ ofertas: [{ ...ofertas[0], precoCentavos: 1, nome: "Inventado" }], origem: "ia", descartadas: 0 }))
    const codigo = await executarAnalisePrecosCli(["arroz", "--ia"], { escrever, analisar, filtrar, desconectar: async () => {}, listar: async () => [{ id: "1", nome: "Arroz 1kg", mercado: "Loja", precoCentavos: 500, url: "https://exemplo.com", tamanhoTexto: null, coletadoEm: new Date("2026-12-21T12:00:00Z") }] })
    expect(codigo).toBe(0)
    expect(filtrar).toHaveBeenCalledOnce()
    expect(escrever.mock.calls[0]?.[0]).toContain("Arroz 1kg")
    expect(escrever.mock.calls[0]?.[0]).not.toContain("Inventado")
    expect(escrever.mock.calls[0]?.[0]).toContain("R$ 5,00")
  })
  it("com --ia mede tokens por etapa, grava no registro e inclui o uso no relatório", async () => {
    const escrever = vi.fn()
    const registrarUso = vi.fn()
    const analisar = vi.fn(async (_termos: string[], deps?: { aoUsar?: (uso: object) => void }) => {
      await deps?.aoUsar?.({
        etapa: "PRE_ANALISE",
        provedor: "openrouter",
        modelo: "openrouter/free",
        tokensEntrada: 50,
        tokensSaida: 10,
        custoCentavos: 0,
        latenciaMs: 400,
      })
      return { alimentos: ["arroz"], termosBusca: ["arroz"], marcasDesejadas: [], termosExcluidos: [], origem: "ia" }
    })
    const filtrar = vi.fn(async (_plano: unknown, ofertas: { codigoExterno: string }[], deps?: { aoUsar?: (uso: object) => void }) => {
      await deps?.aoUsar?.({
        etapa: "POS_PROCESSAMENTO",
        provedor: "openrouter",
        modelo: "openrouter/free",
        tokensEntrada: 200,
        tokensSaida: 20,
        custoCentavos: 0,
        latenciaMs: 600,
      })
      return { ofertas, origem: "ia", descartadas: 0 }
    })
    const codigo = await executarAnalisePrecosCli(["arroz", "--ia"], {
      escrever,
      analisar: analisar as never,
      filtrar: filtrar as never,
      desconectar: async () => undefined,
      registrarUso,
      execucaoId: "exec-analise-1",
      listar: async () => [{ id: "1", nome: "Arroz 1kg", mercado: "Loja", precoCentavos: 500, url: "https://exemplo.com", tamanhoTexto: null, coletadoEm: new Date("2026-12-21T12:00:00Z") }],
    })
    expect(codigo).toBe(0)
    expect(registrarUso).toHaveBeenCalledTimes(2)
    expect(registrarUso).toHaveBeenCalledWith(expect.objectContaining({
      execucaoId: "exec-analise-1",
      origem: "CLI_ANALISE",
      etapa: "PRE_ANALISE",
      tokensEntrada: 50,
      tokensSaida: 10,
    }))
    expect(registrarUso).toHaveBeenCalledWith(expect.objectContaining({
      execucaoId: "exec-analise-1",
      origem: "CLI_ANALISE",
      etapa: "POS_PROCESSAMENTO",
      tokensEntrada: 200,
      tokensSaida: 20,
    }))
    const relatorio = escrever.mock.calls[0]?.[0] as string
    expect(relatorio).toContain("## Uso de IA")
    expect(relatorio).toContain("exec-analise-1")
    expect(relatorio).toContain("280 tokens")
  })
  it("com --gateway recusa a análise sem chave do Vercel AI Gateway", async () => {
    const escrever = vi.fn()
    const analisar = vi.fn()
    expect(await executarAnalisePrecosCli(["arroz", "--gateway"], {
      escrever,
      analisar,
      env: {},
      desconectar: async () => {},
      listar: async () => [],
    })).toBe(1)
    expect(analisar).not.toHaveBeenCalled()
    expect(escrever).toHaveBeenCalledWith(expect.stringContaining("AI_GATEWAY_API_KEY"))
  })
  it("informa erro quando falta produto", async () => {
    const escrever = vi.fn()
    expect(await executarAnalisePrecosCli([], { escrever, desconectar: async () => {} })).toBe(1)
    expect(escrever).toHaveBeenCalledWith(expect.stringContaining("Informe o produto"))
  })
  it("lê --lista, --gateway e --saida", () => {
    expect(lerArgumentosDaAnaliseCli(["--lista", "alimentos.txt", "--gateway", "--saida", "relatorio.md"])).toEqual({
      ajuda: false,
      ia: true,
      gateway: true,
      saida: "relatorio.md",
      lista: "alimentos.txt",
      termos: [],
    })
  })
  it("analisa cada alimento da lista e soma o uso de IA no relatório", async () => {
    const escrever = vi.fn()
    const analisar = vi.fn(async (termos: string[], deps?: { aoUsar?: (uso: object) => void }) => {
      await deps?.aoUsar?.({
        etapa: "PRE_ANALISE",
        provedor: "vercel-ai-gateway",
        modelo: "google/gemini-2.5-flash-lite",
        tokensEntrada: 10,
        tokensSaida: 2,
        custoCentavos: 1,
        latenciaMs: 100,
      })
      return { alimentos: [termos[0]], termosBusca: termos, marcasDesejadas: [], termosExcluidos: [], origem: "ia" }
    })
    const filtrar = vi.fn(async (_plano: unknown, ofertas: { codigoExterno: string }[], deps?: { aoUsar?: (uso: object) => void }) => {
      await deps?.aoUsar?.({
        etapa: "POS_PROCESSAMENTO",
        provedor: "vercel-ai-gateway",
        modelo: "google/gemini-2.5-flash-lite",
        tokensEntrada: 20,
        tokensSaida: 4,
        custoCentavos: 2,
        latenciaMs: 200,
      })
      return { ofertas, origem: "ia", descartadas: 0 }
    })
    const codigo = await executarAnalisePrecosCli(["--lista", "alimentos.txt", "--gateway"], {
      escrever,
      analisar: analisar as never,
      filtrar: filtrar as never,
      desconectar: async () => undefined,
      execucaoId: "exec-lista-1",
      env: { AI_GATEWAY_API_KEY: "chave-teste" },
      lerLista: async () => "farinha de trigo\narroz tipo 1\n",
      listar: async () => [
        { id: "1", nome: "Farinha de trigo 1kg", mercado: "Tenda", precoCentavos: 309, url: "https://exemplo.com/f", tamanhoTexto: null, coletadoEm: new Date("2026-12-25T12:00:00Z") },
        { id: "2", nome: "Arroz tipo 1 5kg", mercado: "Tenda", precoCentavos: 1689, url: "https://exemplo.com/a", tamanhoTexto: null, coletadoEm: new Date("2026-12-25T12:00:00Z") },
      ],
    })
    expect(codigo).toBe(0)
    expect(analisar).toHaveBeenCalledTimes(2)
    expect(analisar).toHaveBeenCalledWith(["farinha de trigo"], expect.objectContaining({
      env: expect.objectContaining({ IA_MERCADO_PROVEDOR: "gateway" }),
    }))
    const relatorio = escrever.mock.calls[0]?.[0] as string
    expect(relatorio).toContain("# Análise de preços da lista")
    expect(relatorio).toContain("## Resumo")
    expect(relatorio).toContain("Farinha de trigo 1kg")
    expect(relatorio).toContain("Arroz tipo 1 5kg")
    expect(relatorio).toContain("## Uso de IA")
    expect(relatorio).toContain("exec-lista-1")
    expect(relatorio).toContain("4 chamada(s)")
    expect(relatorio).toContain("72 tokens")
    expect(relatorio).toContain("R$ 0,06")
  })
  it("recusa lista vazia", async () => {
    const escrever = vi.fn()
    expect(await executarAnalisePrecosCli(["--lista", "alimentos.txt"], {
      escrever,
      desconectar: async () => {},
      lerLista: async () => "# só comentário\n",
    })).toBe(1)
    expect(escrever).toHaveBeenCalledWith("A lista não tem nenhum alimento.")
  })
})
