import { describe, expect, it } from "vitest"

import { ErroParserMercado } from "./tipos"
import {
  adaptadorSonda,
  extrairCategoriasDoSitemapSonda,
  extrairProdutosSonda,
  urlPesquisaSonda,
} from "./sonda"

const HTML_SONDA = `
<script>
gtag("event", "view_item_list", {
  items: [
    {
      item_id: "1000047711",
      item_name: "Farinha de Trigo Tipo 1 Extra Clara Premium Adria Pacote 1kg",
      price: 4.99
    },
    {
      item_id: "1000004992",
      item_name: "Farinha de Trigo Tradicional Tipo 1 Dona Benta Pacote 1kg",
      price: 5.29
    }
  ]
});
</script>
<a href="/delivery/produto/farinha-de-trigo-adria-1kg/1000047711">Adria</a>
`

describe("adaptadorSonda", () => {
  it("monta URL de pesquisa pública permitida pelo robots.txt", () => {
    expect(urlPesquisaSonda("farinha de trigo")).toBe(
      "https://www.sondadelivery.com.br/delivery/busca/farinha%20de%20trigo",
    )
  })

  it("extrai categorias do sitemap do Sonda Delivery", () => {
    const xml = `
      <urlset>
        <url><loc>https://www.sondadelivery.com.br/delivery/categoria/Mercearia-l</loc></url>
        <url><loc>https://www.sondadelivery.com.br/delivery/categoria/Basica</loc></url>
        <url><loc>https://www.sondadelivery.com.br/delivery/carrinho</loc></url>
      </urlset>
    `
    expect(extrairCategoriasDoSitemapSonda(xml)).toEqual([
      "https://www.sondadelivery.com.br/delivery/categoria/Mercearia-l",
      "https://www.sondadelivery.com.br/delivery/categoria/Basica",
    ])
  })

  it("extrai ofertas com nome, preço em centavos e link do produto", () => {
    const ofertas = extrairProdutosSonda(HTML_SONDA)
    expect(ofertas).toHaveLength(2)
    expect(ofertas[0]).toEqual({
      codigoExterno: "1000047711",
      nome: "Farinha de Trigo Tipo 1 Extra Clara Premium Adria Pacote 1kg",
      url: "https://www.sondadelivery.com.br/delivery/produto/farinha-de-trigo-adria-1kg/1000047711",
      precoCentavos: 499,
    })
    expect(ofertas[1]?.precoCentavos).toBe(529)
  })

  it("lança ErroParserMercado quando a página não traz grade nem aviso de busca vazia", async () => {
    await expect(
      adaptadorSonda.lerOfertas(
        async () => new Response("<html><body>layout alterado</body></html>", { status: 200 }),
        "https://www.sondadelivery.com.br/delivery/busca/farinha",
      ),
    ).rejects.toBeInstanceOf(ErroParserMercado)
  })
})
