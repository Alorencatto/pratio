import { describe, expect, it, vi } from "vitest"

import { executarRelatorioUsoIACli, lerArgumentosDoRelatorioUsoIA } from "./uso-tokens-ia-cli"

const registro = {
  execucaoId: "exec-1",
  origem: "CLI_COLETA",
  etapa: "PRE_ANALISE",
  provedor: "openrouter",
  modelo: "openrouter/free",
  tokensEntrada: 100,
  tokensSaida: 20,
  custoCentavos: 0,
  latenciaMs: 400,
  criadoEm: new Date("2026-12-22T10:00:00.000Z"),
}

describe("relatório de uso de tokens de IA", () => {
  it("lê filtros e opções da CLI", () => {
    expect(lerArgumentosDoRelatorioUsoIA([
      "--desde", "2026-12-01",
      "--ate", "2026-12-22",
      "--origem", "CLI_COLETA",
      "--execucoes", "3",
      "--json",
    ])).toEqual({
      ajuda: false,
      desde: "2026-12-01",
      ate: "2026-12-22",
      origem: "CLI_COLETA",
      execucoes: 3,
      json: true,
    })
    expect(() => lerArgumentosDoRelatorioUsoIA(["--execucoes", "-1"])).toThrow("inteiro")
    expect(() => lerArgumentosDoRelatorioUsoIA(["--desconhecida"])).toThrow("Opção desconhecida")
  })

  it("imprime total, grupos por etapa/modelo e execuções recentes", async () => {
    const escrever = vi.fn()
    const listar = vi.fn(async () => ({
      total: { chamadas: 1, tokensEntrada: 100, tokensSaida: 20, tokensTotal: 120, custoCentavos: 0, latenciaMs: 400 },
      porEtapa: [{ chave: "PRE_ANALISE", chamadas: 1, tokensEntrada: 100, tokensSaida: 20, tokensTotal: 120, custoCentavos: 0, latenciaMs: 400 }],
      porModelo: [{ chave: "openrouter/free", chamadas: 1, tokensEntrada: 100, tokensSaida: 20, tokensTotal: 120, custoCentavos: 0, latenciaMs: 400 }],
      porProvedor: [{ chave: "openrouter", chamadas: 1, tokensEntrada: 100, tokensSaida: 20, tokensTotal: 120, custoCentavos: 0, latenciaMs: 400 }],
      execucoes: [{
        execucaoId: "exec-1",
        origem: "CLI_COLETA",
        inicioEm: registro.criadoEm,
        fimEm: registro.criadoEm,
        etapas: ["PRE_ANALISE"],
        modelos: ["openrouter/free"],
        chamadas: 1,
        tokensEntrada: 100,
        tokensSaida: 20,
        tokensTotal: 120,
        custoCentavos: 0,
        latenciaMs: 400,
      }],
    }))
    const codigo = await executarRelatorioUsoIACli(["--origem", "CLI_COLETA"], {
      listar: listar as never,
      escrever,
      desconectar: async () => undefined,
    })
    expect(codigo).toBe(0)
    expect(listar).toHaveBeenCalledWith({ origem: "CLI_COLETA" })
    const texto = escrever.mock.calls[0]?.[0] as string
    expect(texto).toContain("Total: 1 chamada(s)")
    expect(texto).toContain("Por etapa")
    expect(texto).toContain("PRE_ANALISE")
    expect(texto).toContain("Por modelo")
    expect(texto).toContain("exec-1")
  })

  it("aceita --json e devolve o relatório estruturado", async () => {
    const escrever = vi.fn()
    const codigo = await executarRelatorioUsoIACli(["--json"], {
      listar: (async () => ({
        total: { chamadas: 0, tokensEntrada: 0, tokensSaida: 0, tokensTotal: 0, custoCentavos: 0, latenciaMs: 0 },
        porEtapa: [],
        porModelo: [],
        porProvedor: [],
        execucoes: [],
      })) as never,
      escrever,
      desconectar: async () => undefined,
    })
    expect(codigo).toBe(0)
    const json = JSON.parse(escrever.mock.calls[0]?.[0] as string)
    expect(json.total.chamadas).toBe(0)
    expect(json.origem).toBeNull()
  })

  it("valida datas e período invertido", async () => {
    const escrever = vi.fn()
    const codigo = await executarRelatorioUsoIACli(["--desde", "2026-12-22", "--ate", "2026-12-01"], {
      escrever,
      desconectar: async () => undefined,
    })
    expect(codigo).toBe(1)
    expect(escrever).toHaveBeenCalledWith(expect.stringContaining("não pode ser posterior"))
  })
})
