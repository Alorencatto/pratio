import { beforeEach, describe, expect, it, vi } from "vitest"

const URL_FARINHA = "https://www.superpaguemenos.com.br/farinha-de-trigo/p"

const estadoAdapter = vi.hoisted(() => ({ falharParser: true }))
const tentarAssistida = vi.hoisted(() => vi.fn())

const prismaMock = vi.hoisted(() => ({
  coletaMercado: {
    findFirst: vi.fn(),
    findFirstOrThrow: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  mercadoFonte: { update: vi.fn() },
  produtoMercado: { upsert: vi.fn() },
  ofertaMercado: { upsert: vi.fn() },
  insumo: {
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    upsert: vi.fn(),
  },
  insumoPrecoHistorico: { create: vi.fn(), createMany: vi.fn() },
}))

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }))

vi.mock("@/lib/integrations/mercados/adaptadores", async () => {
  const { ErroParserMercado } = await import("@/lib/integrations/mercados/tipos")
  return {
    ADAPTADORES_MERCADO: [
      {
        codigo: "PAGUE_MENOS",
        listarUrls: async () => [URL_FARINHA],
        lerOfertas: async () => {
          if (estadoAdapter.falharParser) {
            throw new ErroParserMercado(URL_FARINHA, "layout novo sem preço público")
          }
          return [{
            codigoExterno: URL_FARINHA,
            nome: "Farinha de Trigo 1kg",
            url: URL_FARINHA,
            precoCentavos: 790,
          }]
        },
      },
    ],
  }
})

vi.mock("@/lib/integrations/mercados/assistencia-mercado", () => ({
  tentarExtrairOfertasColetadasAssistidas: tentarAssistida,
}))

vi.mock("./fontes-mercado", () => ({
  garantirFontesDeMercado: async () => [{
    id: "fonte-1",
    codigo: "PAGUE_MENOS",
    nome: "Super Pague Menos",
    ultimaColetaOkEm: null,
  }],
}))

import { executarColetaDeMercados } from "./coleta-mercados"
import { executarColetaDirecionadaDeMercados } from "./coleta-mercados-direcionada"

function prepararPrisma() {
  prismaMock.coletaMercado.findFirst.mockReset()
  prismaMock.coletaMercado.findFirstOrThrow.mockReset()
  prismaMock.coletaMercado.create.mockReset()
  prismaMock.coletaMercado.update.mockReset()
  prismaMock.mercadoFonte.update.mockReset()
  prismaMock.produtoMercado.upsert.mockReset()
  prismaMock.ofertaMercado.upsert.mockReset()
  for (const fn of [
    ...Object.values(prismaMock.insumo),
    ...Object.values(prismaMock.insumoPrecoHistorico),
  ]) {
    fn.mockReset()
  }

  prismaMock.coletaMercado.findFirst
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(null)
  prismaMock.coletaMercado.findFirstOrThrow.mockResolvedValue({
    id: "coleta-1",
    filaUrls: [URL_FARINHA],
    cursorIndice: 0,
    produtosLidos: 0,
    falhasDeParser: 0,
  })
  prismaMock.coletaMercado.create.mockResolvedValue({ id: "coleta-1" })
  prismaMock.coletaMercado.update.mockResolvedValue({
    id: "coleta-1",
    filaUrls: [URL_FARINHA],
    cursorIndice: 0,
    produtosLidos: 0,
    falhasDeParser: 0,
  })
  prismaMock.mercadoFonte.update.mockResolvedValue({})
  prismaMock.produtoMercado.upsert.mockResolvedValue({ id: "produto-1" })
  prismaMock.ofertaMercado.upsert.mockResolvedValue({ id: "oferta-1" })
}

function conferirSemEscritaEmInsumo() {
  for (const fn of [
    ...Object.values(prismaMock.insumo),
    ...Object.values(prismaMock.insumoPrecoHistorico),
  ]) {
    expect(fn).not.toHaveBeenCalled()
  }
}

describe("fallback opt-in da coleta de mercados", () => {
  beforeEach(() => {
    estadoAdapter.falharParser = true
    tentarAssistida.mockReset()
    prepararPrisma()
  })

  it("sem iaAssistida não chama Crawl4AI/OpenRouter e registra falha de parser sem tocar Insumo", async () => {
    const resultado = await executarColetaDeMercados({
      origem: "manual",
      pausaMs: 0,
      orcamentoMs: 20_000,
      fetchFn: async () => {
        throw new Error("não deveria buscar diretamente")
      },
    })

    expect(tentarAssistida).not.toHaveBeenCalled()
    expect(resultado.falhas).toBe(1)
    expect(resultado.resultados[0]).toMatchObject({
      codigo: "PAGUE_MENOS",
      acao: "falhou",
      produtosLidos: 0,
    })
    expect(prismaMock.coletaMercado.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ falhasDeParser: 1 }),
    }))
    expect(prismaMock.mercadoFonte.update).toHaveBeenCalledWith({
      where: { id: "fonte-1" },
      data: expect.objectContaining({
        ultimoErro: expect.stringContaining("Nenhuma oferta pública"),
      }),
    })
    conferirSemEscritaEmInsumo()
  })

  it("com iaAssistida usa a oferta assistida no catálogo global e não altera Insumo", async () => {
    tentarAssistida.mockResolvedValue([{
      codigoExterno: URL_FARINHA,
      nome: "Farinha de Trigo Dona Benta 1kg",
      url: URL_FARINHA,
      precoCentavos: 890,
      tamanhoPagina: "1kg",
    }])

    const resultado = await executarColetaDeMercados({
      origem: "manual",
      pausaMs: 0,
      orcamentoMs: 20_000,
      iaAssistida: true,
      fetchFn: async () => {
        throw new Error("não deveria buscar diretamente")
      },
    })

    expect(tentarAssistida).toHaveBeenCalledWith(URL_FARINHA)
    expect(resultado.falhas).toBe(0)
    expect(resultado.resultados[0]).toMatchObject({
      codigo: "PAGUE_MENOS",
      produtosLidos: 1,
      concluida: true,
    })
    expect(prismaMock.produtoMercado.upsert).toHaveBeenCalledWith(expect.objectContaining({
      create: expect.objectContaining({
        fonteId: "fonte-1",
        codigoExterno: URL_FARINHA,
        nome: "Farinha de Trigo Dona Benta 1kg",
        precoCentavos: 890,
        quantidadeBase: 1000,
        unidadeBase: "G",
        comparavel: true,
      }),
    }))
    expect(prismaMock.ofertaMercado.upsert).toHaveBeenCalled()
    expect(prismaMock.coletaMercado.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: "CONCLUIDA", erro: null }),
    }))
    conferirSemEscritaEmInsumo()
  })

  it("coleta direcionada também só aciona a IA com opt-in", async () => {
    const resultadoSemIa = await executarColetaDirecionadaDeMercados({
      alimentos: ["farinha de trigo"],
      pausaMs: 0,
      orcamentoMs: 20_000,
      fetchFn: async () => {
        throw new Error("não deveria buscar diretamente")
      },
    })
    expect(tentarAssistida).not.toHaveBeenCalled()
    expect(resultadoSemIa.falhas).toBe(1)

    prepararPrisma()
    prismaMock.coletaMercado.findFirst.mockReset()
    prismaMock.coletaMercado.findFirstOrThrow.mockReset()
    tentarAssistida.mockResolvedValue([{
      codigoExterno: URL_FARINHA,
      nome: "Farinha de Trigo Dona Benta 1kg",
      url: URL_FARINHA,
      precoCentavos: 890,
      tamanhoPagina: "1kg",
    }])

    const resultadoComIa = await executarColetaDirecionadaDeMercados({
      alimentos: ["farinha de trigo"],
      pausaMs: 0,
      orcamentoMs: 20_000,
      iaAssistida: true,
      fetchFn: async () => {
        throw new Error("não deveria buscar diretamente")
      },
    })

    expect(tentarAssistida).toHaveBeenCalledWith(URL_FARINHA)
    expect(resultadoComIa.falhas).toBe(0)
    expect(resultadoComIa.resultados[0]).toMatchObject({ produtosLidos: 1, concluida: true })
    expect(prismaMock.mercadoFonte.update).toHaveBeenCalledWith({
      where: { id: "fonte-1" },
      data: { ultimoErro: null },
    })
    conferirSemEscritaEmInsumo()
  })
})
