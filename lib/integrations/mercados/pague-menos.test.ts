import { describe, expect, it } from "vitest"

import { extrairOfertaPagueMenos, extrairSitemapsDeProduto, extrairUrlsDoSitemapProdutos } from "./pague-menos"

describe("parser Super Pague Menos", () => {
  it("lê sitemap e preço público da página do produto", () => {
    expect(extrairSitemapsDeProduto("https://www.superpaguemenos.com.br/sitemap/product-0.xml")).toEqual([
      "https://www.superpaguemenos.com.br/sitemap/product-0.xml",
    ])
    expect(extrairUrlsDoSitemapProdutos("https://www.superpaguemenos.com.br/leite-1l/p 2026")).toEqual([
      "https://www.superpaguemenos.com.br/leite-1l/p",
    ])
    const html = `
      <meta property="product:price:amount" content="5.99"/>
      <meta property="og:title" content="Leite Longa Vida Parmalat Integral 1l"/>
      "sku":"3000176"
    `
    expect(extrairOfertaPagueMenos(html, "https://www.superpaguemenos.com.br/leite-1l/p")).toEqual({
      codigoExterno: "3000176",
      nome: "Leite Longa Vida Parmalat Integral 1l",
      url: "https://www.superpaguemenos.com.br/leite-1l/p",
      precoCentavos: 599,
    })
  })
})
