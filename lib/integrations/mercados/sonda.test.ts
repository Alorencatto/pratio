import { readFileSync } from "node:fs"
import path from "node:path"

import { describe, expect, it, vi } from "vitest"

import { ErroParserMercado } from "./tipos"
import {
  adaptadorSonda,
  extrairCategoriasDoSitemapSonda,
  extrairProdutosSonda,
  lojaSondaDoCep,
  proximaPaginaSonda,
  urlPesquisaSonda,
} from "./sonda"

const FIXTURE_BUSCA = readFileSync(
  path.resolve(import.meta.dirname, "../../../tests/fixtures/mercados/sonda-busca-farinha.html"),
  "utf8",
)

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

function paginaSalto2(opcoes: { proxima?: boolean; sku?: string; nome?: string; preco?: string } = {}) {
  const sku = opcoes.sku ?? "1000047711"
  const nome = opcoes.nome ?? "Farinha de Trigo Tipo 1 Extra Clara Premium Adria Pacote 1kg"
  const preco = opcoes.preco ?? "4.99"
  const proxima = opcoes.proxima
    ? `<a id="ctl00_conteudo_linkPaginaProxima" href="/salto2/busca/farinha%20de%20trigo/2/18/0/">Próxima Página</a>`
    : ""
  return `
    <script>
      gtag("event", "view_item_list", {
        items: [{
          item_id: "${sku}",
          item_name: "${nome}",
          affiliation: "Salto 2",
          price: ${preco}
        }]
      });
    </script>
    <a href="/salto2/produto/farinha-adria/${sku}">${nome}</a>
    ${proxima}
  `
}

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

  it("ignora o template JavaScript da página real e lê o SKU da Adria", () => {
    const ofertas = extrairProdutosSonda(FIXTURE_BUSCA)
    expect(ofertas.map((oferta) => oferta.codigoExterno)).toEqual(["1000047711", "1000002224"])
    expect(ofertas[0]).toMatchObject({
      nome: "Farinha de Trigo Tipo 1 Extra Clara Premium Adria Pacote 1kg",
      precoCentavos: 499,
      url: "https://www.sondadelivery.com.br/delivery/produto/farinha-de-trigo-tipo-1-extra-clara-premium-adria-pacote-1kg/1000047711",
    })
    expect(ofertas.some((oferta) => oferta.codigoExterno === "'")).toBe(false)
  })

  it("encontra a página seguinte da busca pública", () => {
    expect(proximaPaginaSonda(FIXTURE_BUSCA, "https://www.sondadelivery.com.br/delivery/busca/farinha%20de%20trigo")).toBe(
      "https://www.sondadelivery.com.br/delivery/busca/farinha%20de%20trigo/2/18/0/",
    )
  })

  it("escolhe a loja Sonda pelo CEP de configuração", () => {
    expect(lojaSondaDoCep("13327-300")).toEqual({ slug: "salto2", afiliacao: "Salto 2" })
    expect(lojaSondaDoCep("13323000")).toEqual({ slug: "salto1", afiliacao: "Salto 1" })
    expect(lojaSondaDoCep("03112-000")).toBeNull()
  })

  it("grava só o preço da loja resolvida pelo CEP e segue a página seguinte", async () => {
    const fetchFn = vi.fn(async (url: string) => {
      if (String(url).includes("/2/18/0/")) {
        return new Response(paginaSalto2({
          sku: "1000002224",
          nome: "Farinha de Trigo Tradicional Tipo 1 Dona Benta Pacote 1kg",
          preco: "5.29",
        }), { status: 200 })
      }
      return new Response(paginaSalto2({ proxima: true }), { status: 200 })
    })

    const ofertas = await adaptadorSonda.lerOfertas(
      fetchFn,
      "https://www.sondadelivery.com.br/delivery/busca/farinha%20de%20trigo",
      { cep: "13327-300" },
    )

    expect(fetchFn.mock.calls.map((chamada) => chamada[0])).toEqual([
      "https://www.sondadelivery.com.br/salto2/busca/farinha%20de%20trigo",
      "https://www.sondadelivery.com.br/salto2/busca/farinha%20de%20trigo/2/18/0/",
    ])
    expect(ofertas.map((oferta) => oferta.codigoExterno)).toEqual(["1000047711", "1000002224"])
    expect(ofertas[1]?.precoCentavos).toBe(529)
  })

  it("não persiste preço da Mooca quando o CEP de configuração é de Salto", async () => {
    await expect(
      adaptadorSonda.lerOfertas(
        async () => new Response(FIXTURE_BUSCA, { status: 200 }),
        "https://www.sondadelivery.com.br/delivery/busca/farinha%20de%20trigo",
        { cep: "13327-300" },
      ),
    ).rejects.toThrow(/Salto 2|CEP/)
  })

  it("falha sem gravar quando o CEP de configuração não resolve loja atendida", async () => {
    const fetchFn = vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === "POST") {
        return new Response(
          `<div id="ctl00_uscLogin_ucDisponibilidadeEntrega_divResultado"><h3 class="help-title nao-disponivel">Região não atendida</h3><p>Infelizmente ainda não atendemos a sua região.</p></div>`,
          { status: 200 },
        )
      }
      return new Response(FIXTURE_BUSCA, { status: 200 })
    })

    await expect(
      adaptadorSonda.lerOfertas(
        fetchFn,
        "https://www.sondadelivery.com.br/delivery/busca/farinha%20de%20trigo",
        { cep: "13321-384" },
      ),
    ).rejects.toThrow(/CEP|não atend/)
  })

  it("lança ErroParserMercado quando a página não traz grade nem aviso de busca vazia", async () => {
    await expect(
      adaptadorSonda.lerOfertas(
        async () => new Response("<html><body>layout alterado</body></html>", { status: 200 }),
        "https://www.sondadelivery.com.br/salto2/busca/farinha",
        { cep: "13327-300" },
      ),
    ).rejects.toBeInstanceOf(ErroParserMercado)
  })
})
