import { describe, expect, it } from "vitest"

import {
  extrairTamanhoDaPaginaPublica,
  nomePrecisaDeTamanhoDaPagina,
} from "./tamanho-pagina"

describe("extrairTamanhoDaPaginaPublica", () => {
  it("lê JSON-LD Product com peso", () => {
    const html = `
      <script type="application/ld+json">
        {"@context":"https://schema.org","@type":"Product","name":"Feijão Carioca Camil",
         "weight":{"@type":"QuantitativeValue","value":1000,"unitCode":"GRM"}}
      </script>
    `
    expect(extrairTamanhoDaPaginaPublica(html)).toBe("1000 g")
  })

  it("lê meta itemprop de peso e especificação visível", () => {
    expect(extrairTamanhoDaPaginaPublica(
      `<meta itemprop="weight" content="1 kg"/><h1>Feijão Carioca Camil</h1>`,
    )).toBe("1 kg")
    expect(extrairTamanhoDaPaginaPublica(
      `<div>Peso drenado: <strong>250g</strong></div><h1>Pêssego em Calda 470g</h1>`,
    )).toBe("peso drenado 250g")
  })

  it("usa o slug público como fallback e combina multipack com o título", () => {
    const html = `
      <meta property="og:title" content="Leite Fermentado Yakult 40 com 6 Unidades"/>
      <h1>Leite Fermentado Yakult 40 com 6 Unidades</h1>
    `
    const url = "https://www.superpaguemenos.com.br/iog-ferment-yakult-40-c-6-80g-desn/p"
    expect(extrairTamanhoDaPaginaPublica(html, url)).toBe("80g com 6 Unidades")
    expect(extrairTamanhoDaPaginaPublica(
      `<title>Farinha de Trigo Nita 1kg | Tenda Atacado</title>`,
      "https://www.tendaatacado.com.br/produto/farinha-de-trigo-nita-1kg-1478",
    )).toBe("1kg")
  })

  it("não transforma descrição repetida sem tamanho em peso", () => {
    const html = `
      <title>Leite Fermentado Yakult 40 com 6 Unidades</title>
      <meta name="description" content="Compre Leite Fermentado Yakult 40 com 6 Unidades na loja online."/>
    `
    expect(extrairTamanhoDaPaginaPublica(html, "https://www.superpaguemenos.com.br/iog-ferment-yakult-40-c-6-80g-desn/p"))
      .toBe("80g com 6 Unidades")
    expect(extrairTamanhoDaPaginaPublica(html, "https://www.superpaguemenos.com.br/iog-ferment-yakult-40-c-6-desn/p"))
      .toBe("6 Unidades")
  })

  it("indica quando o nome precisa de complemento da página", () => {
    expect(nomePrecisaDeTamanhoDaPagina("Farinha de Trigo Nita 1kg")).toBe(false)
    expect(nomePrecisaDeTamanhoDaPagina("Leite Fermentado Yakult 40 com 6 Unidades")).toBe(true)
    expect(nomePrecisaDeTamanhoDaPagina("Feijão Carioca Camil")).toBe(true)
  })
})
