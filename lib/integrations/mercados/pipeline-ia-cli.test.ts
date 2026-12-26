import { describe, expect, it, vi } from "vitest"

import { extrairOfertasAssistidasMercado } from "./assistencia-mercado"
import { analisarRequisicaoCliComIA, posProcessarOfertasCliComIA } from "./pipeline-ia-cli"

function respostaOpenRouter(conteudo: unknown, modelo = "openrouter/free") {
  return new Response(
    JSON.stringify({
      model: modelo,
      choices: [{ message: { content: JSON.stringify(conteudo) } }],
      usage: { cost: 0, prompt_tokens: 10, completion_tokens: 5 },
    }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  )
}

describe("pipeline-ia-cli (pré-análise -> crawler -> pós-processamento)", () => {
  it("estágio 1: analisa texto bruto do CLI com IA gratuita e extrai alimentos, termos, marcas e exclusões", async () => {
    const fetchFn = vi.fn(async () =>
      respostaOpenRouter({
        alimentos: ["Farinha de trigo"],
        termosBusca: ["farinha de trigo"],
        marcasDesejadas: ["Dona Benta"],
        termosExcluidos: ["farinha láctea", "biscoito"],
      }),
    )

    const aoUsar = vi.fn()
    const plano = await analisarRequisicaoCliComIA(["quero comparar farinha de trigo dona benta"], {
      fetchFn,
      env: { OPENROUTER_API_KEY: "sk-or-teste" },
      aoUsar,
    })

    expect(aoUsar).toHaveBeenCalledWith({
      etapa: "PRE_ANALISE",
      provedor: "openrouter",
      modelo: "openrouter/free",
      tokensEntrada: 10,
      tokensSaida: 5,
      tokensTotal: 15,
      custoCentavos: 0,
      latenciaMs: expect.any(Number),
    })
    expect(plano).toEqual({
      alimentos: ["Farinha de trigo"],
      termosBusca: ["farinha de trigo"],
      marcasDesejadas: ["Dona Benta"],
      termosExcluidos: ["farinha láctea", "biscoito"],
      origem: "ia",
      modelo: "openrouter/free",
    })
  })

  it("estágio 1: faz fallback determinístico seguro quando a IA não está configurada", async () => {
    const plano = await analisarRequisicaoCliComIA(["farinha de trigo"], { env: {} })
    expect(plano.origem).toBe("deterministico")
    expect(plano.alimentos).toEqual(["farinha de trigo"])
    expect(plano.aviso).toContain("OpenRouter gratuito não configurado")
  })

  it("estágio 2: extrai múltiplas ofertas de página crawleada via Crawl4AI + IA gratuita", async () => {
    const crawl4ai = vi.fn(async () => "Farinha Dona Benta 1kg R$ 5,39 | Farinha Renata 1kg R$ 4,89")
    const fetchFn = vi.fn(async () =>
      respostaOpenRouter({
        ofertas: [
          { nome: "Farinha de Trigo Dona Benta 1kg", precoCentavos: 539, tamanhoTexto: "1kg" },
          { nome: "Farinha de Trigo Renata 1kg", precoCentavos: 489, tamanhoTexto: "1kg" },
        ],
      }),
    )

    const aoUsar = vi.fn()
    const ofertas = await extrairOfertasAssistidasMercado("https://www.loja.deltasuper.com.br/", {
      crawl4ai,
      fetchFn,
      env: { OPENROUTER_API_KEY: "sk-or-teste" },
      aoUsar,
    })

    expect(aoUsar).toHaveBeenCalledWith(expect.objectContaining({
      etapa: "EXTRACAO_CRAWLER",
      tokensEntrada: 10,
      tokensSaida: 5,
      tokensTotal: 15,
    }))
    expect(ofertas).toHaveLength(2)
    expect(ofertas[0]).toMatchObject({
      nome: "Farinha de Trigo Dona Benta 1kg",
      precoCentavos: 539,
      tamanhoPagina: "1kg",
    })
  })

  it("estágio 3: pós-processa ofertas com IA descartando falsos positivos e preservando precoCentavos original", async () => {
    const fetchFn = vi.fn(async () =>
      respostaOpenRouter({
        itens: [
          {
            indice: 0,
            relevante: true,
            nomePadronizado: "Farinha de Trigo Dona Benta Tradicional 1kg",
            tamanhoTexto: "1kg",
            motivo: "compatível",
          },
          {
            indice: 1,
            relevante: false,
            nomePadronizado: null,
            tamanhoTexto: null,
            motivo: "mistura para bolo",
          },
        ],
      }),
    )

    const plano = {
      alimentos: ["Farinha de trigo"],
      termosBusca: ["farinha de trigo"],
      marcasDesejadas: ["Dona Benta"],
      termosExcluidos: ["farinha láctea"],
      origem: "ia" as const,
    }

    const aoUsar = vi.fn()
    const resultado = await posProcessarOfertasCliComIA(
      plano,
      [
        {
          codigoExterno: "sku-1",
          nome: "Farinha De Trigo Dona Benta Tradicional 1kg",
          url: "https://www.sondadelivery.com.br/delivery/produto/1",
          precoCentavos: 499,
        },
        {
          codigoExterno: "sku-2",
          nome: "Farinha de Trigo Dona Benta Mistura Especial 1kg",
          url: "https://www.sondadelivery.com.br/delivery/produto/2",
          precoCentavos: 699,
        },
        {
          codigoExterno: "sku-3",
          nome: "Farinha Láctea Nestlé 210g",
          url: "https://www.sondadelivery.com.br/delivery/produto/3",
          precoCentavos: 890,
        },
      ],
      { fetchFn, env: { OPENROUTER_API_KEY: "sk-or-teste" }, aoUsar },
    )

    expect(aoUsar).toHaveBeenCalledWith(expect.objectContaining({
      etapa: "POS_PROCESSAMENTO",
      tokensEntrada: 10,
      tokensSaida: 5,
      tokensTotal: 15,
    }))
    expect(resultado.origem).toBe("ia")
    expect(resultado.ofertas).toHaveLength(1)
    expect(resultado.ofertas[0]).toEqual({
      codigoExterno: "sku-1",
      nome: "Farinha de Trigo Dona Benta Tradicional 1kg",
      url: "https://www.sondadelivery.com.br/delivery/produto/1",
      precoCentavos: 499,
      tamanhoPagina: "1kg",
    })
    expect(resultado.descartadas).toBe(2)
  })

  it("registra tokens da pré-análise mesmo quando o JSON da IA é inválido e o fallback assume", async () => {
    const fetchFn = vi.fn(async () =>
      new Response(
        JSON.stringify({
          model: "openrouter/free",
          choices: [{ message: { content: "não é json" } }],
          usage: { cost: 0, prompt_tokens: 40, completion_tokens: 8 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    )
    const aoUsar = vi.fn()
    const plano = await analisarRequisicaoCliComIA(["farinha de trigo"], {
      fetchFn,
      env: { OPENROUTER_API_KEY: "sk-or-teste" },
      aoUsar,
    })
    expect(plano.origem).toBe("deterministico")
    expect(aoUsar).toHaveBeenCalledWith(expect.objectContaining({
      etapa: "PRE_ANALISE",
      tokensEntrada: 40,
      tokensSaida: 8,
      tokensTotal: 48,
    }))
  })

  it("estágio 1: com Gateway usa o modelo pago configurado e registra o provedor", async () => {
    const fetchFn = vi.fn(async () =>
      respostaOpenRouter({
        alimentos: ["Farinha de trigo"],
        termosBusca: ["farinha de trigo"],
        marcasDesejadas: [],
        termosExcluidos: [],
      }, "google/gemini-2.5-flash-lite"),
    )
    const aoUsar = vi.fn()
    const plano = await analisarRequisicaoCliComIA(["farinha de trigo"], {
      fetchFn,
      env: { IA_MERCADO_PROVEDOR: "gateway", AI_GATEWAY_API_KEY: "gw-teste" },
      aoUsar,
    })
    expect(plano.origem).toBe("ia")
    expect(aoUsar).toHaveBeenCalledWith(expect.objectContaining({
      etapa: "PRE_ANALISE",
      provedor: "vercel-ai-gateway",
      modelo: "google/gemini-2.5-flash-lite",
    }))
    expect(fetchFn).toHaveBeenCalledWith(
      "https://ai-gateway.vercel.sh/v1/chat/completions",
      expect.any(Object),
    )
  })
})
