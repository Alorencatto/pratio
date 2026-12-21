import { describe, expect, it, vi } from "vitest"

import {
  CATEGORIAS_SAO_VICENTE,
  extrairCaminhosCategoriaSaoVicente,
  extrairProdutosSaoVicente,
  lerCategoriaSaoVicente,
  urlPesquisaSaoVicente,
} from "./sao-vicente"

describe("parser São Vicente", () => {
  it("lê a grade pública de produtos com preço", () => {
    const html = `<search-card-grid products="[{&quot;id&quot;:&quot;97505&quot;,&quot;productName&quot;:&quot;Café Em Pó 3 Corações Tradicional 500g&quot;,&quot;price&quot;:{&quot;sales&quot;:{&quot;value&quot;:29.9}}}]"></search-card-grid>`
    expect(extrairProdutosSaoVicente(html)).toEqual([
      {
        codigoExterno: "97505",
        nome: "Café Em Pó 3 Corações Tradicional 500g",
        url: "https://www.svicente.com.br/97505",
        precoCentavos: 2990,
      },
    ])
  })

  it("usa o caminho acentuado de frios e as subcategorias do menu", () => {
    expect(CATEGORIAS_SAO_VICENTE).toContain("/frios-e-laticínios")
    const html = `
      <a href="/trigo-1" class="menudesktop-subsubcategories-list">Trigo</a>
      <a href="/frios-e-latic%C3%ADnios" class="menudesktop-subsubcategories-list">Frios</a>
    `
    expect(extrairCaminhosCategoriaSaoVicente(html)).toEqual(["/trigo-1", "/frios-e-latic%C3%ADnios"])
    expect(urlPesquisaSaoVicente("farinha")).toBe("https://www.svicente.com.br/pesquisa?q=farinha")
  })

  it("pagina a grade até a última página", async () => {
    const pagina = (id: string, nome: string) =>
      `<search-card-grid products="[{&quot;id&quot;:&quot;${id}&quot;,&quot;productName&quot;:&quot;${nome}&quot;,&quot;price&quot;:{&quot;sales&quot;:{&quot;value&quot;:5.5}}}]"></search-card-grid>
       Search-UpdateGrid?q=farinha&amp;start=0&amp;sz=1`
    const fetchFn = vi.fn(async (url: string) => {
      if (String(url).includes("start=1")) return new Response(pagina("2", "Farinha 2"), { status: 200 })
      if (String(url).includes("start=2")) return new Response("<html></html>", { status: 200 })
      return new Response(pagina("1", "Farinha 1"), { status: 200 })
    })

    await expect(lerCategoriaSaoVicente(fetchFn, "https://www.svicente.com.br/pesquisa?q=farinha")).resolves.toEqual([
      expect.objectContaining({ codigoExterno: "1", nome: "Farinha 1" }),
      expect.objectContaining({ codigoExterno: "2", nome: "Farinha 2" }),
    ])
  })
})
