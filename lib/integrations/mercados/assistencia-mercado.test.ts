import { describe, expect, it, vi } from "vitest"

import {
  extrairOfertaAssistidaMercado,
  ofertaColetadaAssistida,
  tentarExtrairOfertaColetadaAssistida,
} from "./assistencia-mercado"

const URL_PUBLICA = "https://www.superpaguemenos.com.br/iog-ferment-yakult-40-c-6-80g-desn/p"

function interpretacao(override: Partial<Awaited<ReturnType<typeof extrairOfertaAssistidaMercado>>> = {}) {
  return {
    nome: "Leite Fermentado Yakult 40 com 6 Unidades",
    precoCentavos: 1499,
    tamanhoTexto: "80g com 6 Unidades",
    quantidadeBase: 480,
    unidadeBase: "G" as const,
    modelo: "recursive/flint-v1.1:free",
    tokensEntrada: 10,
    tokensSaida: 5,
    tokensTotal: 15,
    custoCentavos: 0,
    latenciaMs: 900,
    ...override,
  }
}

describe("extrairOfertaAssistidaMercado", () => {
  it("combina Crawl4AI e OpenRouter gratuito e normaliza multipack para unidade base", async () => {
    const crawl4ai = vi.fn(async () => "Leite Fermentado Yakult 40 com 6 Unidades R$ 14,99")
    const openrouter = vi.fn(async () => ({
      nome: "Leite Fermentado Yakult 40 com 6 Unidades",
      precoCentavos: 1499,
      tamanhoTexto: "80g com 6 Unidades",
      provedor: "openrouter" as const,
      modelo: "recursive/flint-v1.1:free",
      tokensEntrada: 10,
      tokensSaida: 5,
      tokensTotal: 15,
      custoCentavos: 0,
      latenciaMs: 900,
    }))

    const oferta = await extrairOfertaAssistidaMercado(URL_PUBLICA, { crawl4ai, openrouter })

    expect(crawl4ai).toHaveBeenCalledWith(URL_PUBLICA)
    expect(openrouter).toHaveBeenCalledWith({
      url: URL_PUBLICA,
      markdown: "Leite Fermentado Yakult 40 com 6 Unidades R$ 14,99",
    })
    expect(oferta).toMatchObject({
      nome: "Leite Fermentado Yakult 40 com 6 Unidades",
      precoCentavos: 1499,
      quantidadeBase: 480,
      unidadeBase: "G",
      modelo: "recursive/flint-v1.1:free",
      custoCentavos: 0,
    })
  })

  it("recusa leitura sem nome ou preço público", async () => {
    await expect(extrairOfertaAssistidaMercado(URL_PUBLICA, {
      crawl4ai: async () => "Página pede CEP",
      openrouter: async () => ({
        nome: "Yakult",
        precoCentavos: null,
        tamanhoTexto: null,
        provedor: "openrouter" as const,
        modelo: "openrouter/free",
        tokensEntrada: 0,
        tokensSaida: 0,
        tokensTotal: 0,
        custoCentavos: 0,
        latenciaMs: 100,
      }),
    })).rejects.toThrow("não encontrou nome ou preço público")
  })
})

describe("fallback assistido da coleta", () => {
  it("transforma a leitura em oferta gravável mantendo a URL como código estável", () => {
    const oferta = ofertaColetadaAssistida(URL_PUBLICA, interpretacao())
    expect(oferta).toEqual({
      codigoExterno: URL_PUBLICA,
      nome: "Leite Fermentado Yakult 40 com 6 Unidades",
      url: URL_PUBLICA,
      precoCentavos: 1499,
      tamanhoPagina: "80g com 6 Unidades",
    })
  })

  it("devolve nulo sem derrubar a coleta quando a leitura assistida falha", async () => {
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => undefined)
    const resultado = await tentarExtrairOfertaColetadaAssistida(URL_PUBLICA, {
      crawl4ai: async () => {
        throw new Error("robots.txt bloqueou")
      },
    })
    expect(resultado).toBeNull()
    expect(aviso).toHaveBeenCalledWith(expect.stringContaining("robots.txt bloqueou"))
    aviso.mockRestore()
  })
})
