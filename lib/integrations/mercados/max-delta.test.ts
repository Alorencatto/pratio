import { describe, expect, it } from "vitest"

import { adaptadorDelta, extrairProdutosDelta } from "./delta"
import { adaptadorMaxAtacadista, extrairProdutosMaxAtacadista } from "./max-atacadista"
const HTML_JSON_LD = `
<html><head>
<script type="application/ld+json">
{
  "@type": "ItemList",
  "itemListElement": [
    {
      "item": {
        "@type": "Product",
        "sku": "sku-1",
        "name": "Farinha de Trigo Dona Benta 1kg",
        "url": "/produto/farinha-dona-benta-1kg",
        "offers": { "price": "5.49" }
      }
    }
  ]
}
</script>
</head><body></body></html>
`

describe("adaptadorMaxAtacadista e adaptadorDelta", () => {
  it("Max Atacadista extrai JSON-LD quando presente e sinaliza indisponibilidade em página institucional sem preço", async () => {
    const ofertas = extrairProdutosMaxAtacadista(HTML_JSON_LD, "https://www.maxatacadista.com.br/promocoes")
    expect(ofertas).toEqual([
      {
        codigoExterno: "sku-1",
        nome: "Farinha de Trigo Dona Benta 1kg",
        url: "https://www.maxatacadista.com.br/produto/farinha-dona-benta-1kg",
        precoCentavos: 549,
      },
    ])

    await expect(
      adaptadorMaxAtacadista.lerOfertas(
        async () => new Response("<html><body><title>Max Atacadista</title></body></html>", { status: 200 }),
        "https://www.maxatacadista.com.br/promocoes",
      ),
    ).rejects.toThrow(/não publica preço|indisponível/)
  })

  it("Delta extrai JSON-LD quando presente, bloqueia rotas do robots.txt e sinaliza indisponibilidade em SPA vazia", async () => {
    const ofertas = extrairProdutosDelta(HTML_JSON_LD, "https://www.loja.deltasuper.com.br/")
    expect(ofertas[0]).toMatchObject({
      codigoExterno: "sku-1",
      nome: "Farinha de Trigo Dona Benta 1kg",
      precoCentavos: 549,
    })

    await expect(
      adaptadorDelta.lerOfertas(
        async () => new Response("<html><body><vip-root></vip-root></body></html>", { status: 200 }),
        "https://www.loja.deltasuper.com.br/busca?q=farinha",
      ),
    ).rejects.toThrow("robots.txt")

    await expect(
      adaptadorDelta.lerOfertas(
        async () => new Response("<html><body><vip-root></vip-root></body></html>", { status: 200 }),
        "https://www.loja.deltasuper.com.br/",
      ),
    ).rejects.toThrow(/não publicou preço|indisponível|HTTP 403/)
  })

  it("Delta trata HTTP 403 como bloqueio e não segue para leitura assistida", async () => {
    await expect(
      adaptadorDelta.lerOfertas(
        async () => new Response("bloqueado", { status: 403 }),
        "https://www.loja.deltasuper.com.br/",
      ),
    ).rejects.toThrow(/HTTP 403/)
  })
})
