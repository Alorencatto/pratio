import { describe, expect, it, vi } from "vitest"

const prismaMock = vi.hoisted(() => ({
  usoTokensIA: {
    create: vi.fn(),
    findMany: vi.fn(),
  },
}))

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

import { consultarUsoTokensIA, criarMedidorUsoIA, registrarUsoTokensIA } from "./uso-tokens-ia"

const medicao = {
  etapa: "PRE_ANALISE",
  provedor: "openrouter",
  modelo: "openrouter/free",
  tokensEntrada: 100,
  tokensSaida: 20,
  custoCentavos: 0,
  latenciaMs: 250,
}

describe("serviço de uso de tokens de IA", () => {
  it("acumula registros da execução e persiste cada chamada com o mesmo execucaoId", async () => {
    const registrar = vi.fn()
    const medidor = criarMedidorUsoIA({ origem: "CLI_COLETA", execucaoId: "exec-1", registrar })
    await medidor.aoUsar(medicao)
    await medidor.aoUsar({ ...medicao, etapa: "EXTRACAO_CRAWLER", tokensEntrada: 500, tokensSaida: 100 })

    expect(medidor.execucaoId).toBe("exec-1")
    expect(medidor.registros).toHaveLength(2)
    expect(registrar).toHaveBeenCalledTimes(2)
    expect(registrar).toHaveBeenNthCalledWith(1, expect.objectContaining({
      execucaoId: "exec-1",
      origem: "CLI_COLETA",
      etapa: "PRE_ANALISE",
      criadoEm: expect.any(Date),
    }))
    expect(medidor.resumir().total).toMatchObject({
      chamadas: 2,
      tokensEntrada: 600,
      tokensSaida: 120,
      tokensTotal: 720,
    })
  })

  it("mantém o resumo em memória mesmo quando a gravação falha", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    const medidor = criarMedidorUsoIA({
      origem: "CLI_COLETA",
      registrar: async () => {
        throw new Error("banco fora do ar")
      },
    })
    await expect(medidor.aoUsar(medicao)).resolves.toBeUndefined()
    expect(medidor.resumir().total.tokensTotal).toBe(120)
    expect(aviso).toHaveBeenCalledWith("Uso de IA não foi gravado: banco fora do ar")
    aviso.mockRestore()
  })

  it("grava tokensTotal como soma de entrada e saída", async () => {
    prismaMock.usoTokensIA.create.mockResolvedValue({})
    await registrarUsoTokensIA({
      execucaoId: "exec-2",
      origem: "CLI_ANALISE",
      ...medicao,
      criadoEm: new Date("2026-12-22T10:00:00.000Z"),
    })
    expect(prismaMock.usoTokensIA.create).toHaveBeenCalledWith({
      data: {
        execucaoId: "exec-2",
        origem: "CLI_ANALISE",
        etapa: "PRE_ANALISE",
        provedor: "openrouter",
        modelo: "openrouter/free",
        tokensEntrada: 100,
        tokensSaida: 20,
        tokensTotal: 120,
        custoCentavos: 0,
        latenciaMs: 250,
        criadoEm: new Date("2026-12-22T10:00:00.000Z"),
      },
    })
  })

  it("consulta com filtros de período e origem e devolve execuções agrupadas", async () => {
    prismaMock.usoTokensIA.findMany.mockResolvedValue([
      {
        execucaoId: "exec-3",
        origem: "PAINEL_PESQUISA",
        ...medicao,
        criadoEm: new Date("2026-12-22T12:00:00.000Z"),
      },
    ])
    const desde = new Date("2026-12-01T00:00:00.000Z")
    const ate = new Date("2026-12-22T23:59:59.999Z")
    const relatorio = await consultarUsoTokensIA({ origem: "PAINEL_PESQUISA", desde, ate })

    expect(prismaMock.usoTokensIA.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        origem: "PAINEL_PESQUISA",
        criadoEm: { gte: desde, lte: ate },
      },
    }))
    expect(relatorio.total.tokensTotal).toBe(120)
    expect(relatorio.execucoes).toHaveLength(1)
    expect(relatorio.execucoes[0]?.execucaoId).toBe("exec-3")
  })
})
