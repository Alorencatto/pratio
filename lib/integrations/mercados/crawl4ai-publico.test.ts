import { describe, expect, it, vi } from "vitest"

import {
  extrairMarkdownPublicoComCrawl4Ai,
  interpretarSaidaCrawl4Ai,
  LIMITE_MARKDOWN_PUBLICO,
  validarUrlPublicaDeMercado,
} from "./crawl4ai-publico"

describe("validarUrlPublicaDeMercado", () => {
  it("aceita páginas públicas dos mercados configurados", () => {
    expect(validarUrlPublicaDeMercado(
      "https://www.superpaguemenos.com.br/farinha-de-trigo-dona-benta-1kg/p",
    ).hostname).toBe("www.superpaguemenos.com.br")
    expect(validarUrlPublicaDeMercado("https://www.svicente.com.br/mercearia").hostname)
      .toBe("www.svicente.com.br")
    expect(validarUrlPublicaDeMercado("https://www.tendaatacado.com.br/produto/farinha-1kg-123").hostname)
      .toBe("www.tendaatacado.com.br")
    expect(validarUrlPublicaDeMercado("https://www.sondadelivery.com.br/delivery/busca/farinha").hostname)
      .toBe("www.sondadelivery.com.br")
    expect(validarUrlPublicaDeMercado("https://www.maxatacadista.com.br/promocoes").hostname)
      .toBe("www.maxatacadista.com.br")
    expect(validarUrlPublicaDeMercado("https://www.loja.deltasuper.com.br/").hostname)
      .toBe("www.loja.deltasuper.com.br")
  })

  it("recusa domínios fora do catálogo e páginas privadas", () => {
    expect(() => validarUrlPublicaDeMercado("https://exemplo.com/produto")).toThrow("mercados configurados")
    expect(() => validarUrlPublicaDeMercado("ftp://www.superpaguemenos.com.br/produto")).toThrow(/http\(s\)/)
    expect(() => validarUrlPublicaDeMercado("https://www.superpaguemenos.com.br/login"))
      .toThrow("robots.txt")
    expect(() => validarUrlPublicaDeMercado("https://www.superpaguemenos.com.br/carrinho"))
      .toThrow("robots.txt")
    expect(() => validarUrlPublicaDeMercado("https://www.loja.deltasuper.com.br/busca?q=farinha"))
      .toThrow("robots.txt")
    expect(() => validarUrlPublicaDeMercado("https://www.sondadelivery.com.br/delivery/carrinho"))
      .toThrow("robots.txt")
  })

  it("respeita as rotas proibidas do robots.txt da Tenda", () => {
    expect(() => validarUrlPublicaDeMercado("https://www.tendaatacado.com.br/busca?q=farinha"))
      .toThrow("robots.txt")
    expect(() => validarUrlPublicaDeMercado("https://www.tendaatacado.com.br/produto?region_id=1"))
      .toThrow("robots.txt")
    expect(() => validarUrlPublicaDeMercado("https://www.tendaatacado.com.br/produto?PS=10"))
      .toThrow("robots.txt")
    expect(() => validarUrlPublicaDeMercado("https://www.tendaatacado.com.br/produto?listaId=2"))
      .toThrow("robots.txt")
  })
})

describe("interpretarSaidaCrawl4Ai", () => {
  it("lê o contrato JSON devolvido pelo helper Python", () => {
    expect(interpretarSaidaCrawl4Ai(JSON.stringify({
      ok: true,
      url: "https://www.superpaguemenos.com.br/produto/p",
      markdown: "Farinha de Trigo 1kg R$ 8,90",
      statusCode: 200,
      erro: null,
    }))).toEqual({
      ok: true,
      url: "https://www.superpaguemenos.com.br/produto/p",
      markdown: "Farinha de Trigo 1kg R$ 8,90",
      statusCode: 200,
      erro: null,
    })
  })

  it("falha com texto claro quando não há JSON ou o contrato está incompleto", () => {
    expect(() => interpretarSaidaCrawl4Ai("não é json")).toThrow("JSON válido")
    expect(() => interpretarSaidaCrawl4Ai(JSON.stringify({ markdown: "sem ok" }))).toThrow("contrato esperado")
  })
})

describe("extrairMarkdownPublicoComCrawl4Ai", () => {
  it("executa o runner, limita o markdown e valida a URL final", async () => {
    const runner = vi.fn(async () => JSON.stringify({
      ok: true,
      url: "https://www.tendaatacado.com.br/produto/farinha-1kg-123",
      markdown: `  ${"x".repeat(LIMITE_MARKDOWN_PUBLICO + 50)}  `,
      statusCode: 200,
      erro: null,
    }))

    const markdown = await extrairMarkdownPublicoComCrawl4Ai(
      "https://www.tendaatacado.com.br/produto/farinha-1kg-123",
      { runner, timeoutMs: 12_000 },
    )

    expect(markdown).toHaveLength(LIMITE_MARKDOWN_PUBLICO)
    expect(runner).toHaveBeenCalledWith(
      "https://www.tendaatacado.com.br/produto/farinha-1kg-123",
      { timeoutMs: 12_000 },
    )
  })

  it("recusa redirecionamento para área privada ou domínio externo", async () => {
    const runner = vi.fn(async () => JSON.stringify({
      ok: true,
      url: "https://www.superpaguemenos.com.br/login",
      markdown: "conteúdo",
      statusCode: 200,
      erro: null,
    }))
    await expect(extrairMarkdownPublicoComCrawl4Ai(
      "https://www.superpaguemenos.com.br/produto/p",
      { runner },
    )).rejects.toThrow("robots.txt")
  })

  it("propaga erro legível quando robots.txt ou a página impedem a leitura", async () => {
    const runner = vi.fn(async () => JSON.stringify({
      ok: false,
      url: "https://www.tendaatacado.com.br/produto/p",
      markdown: "",
      statusCode: 403,
      erro: "Bloqueado por robots.txt",
    }))
    await expect(extrairMarkdownPublicoComCrawl4Ai(
      "https://www.tendaatacado.com.br/produto/p",
      { runner },
    )).rejects.toThrow("robots.txt, bloqueio ou página vazia")
    await expect(extrairMarkdownPublicoComCrawl4Ai(
      "https://www.tendaatacado.com.br/produto/p",
      { runner },
    )).rejects.toThrow(/Bloqueado por robots\.txt/)
  })
})
