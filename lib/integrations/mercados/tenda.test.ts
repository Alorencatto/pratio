import { describe, expect, it, vi } from "vitest"

import { adaptadorTenda, extrairOfertaTenda, extrairUrlsSitemapTenda } from "./tenda"

describe("adaptador Tenda", () => {
  it("parte do sitemap de produtos e lê o preço da página", () => {
    expect(extrairUrlsSitemapTenda(`
      https://www.tendaatacado.com.br/produto/fermento-em-po-quimico-nita-2kg-29993
    `)).toEqual(["https://www.tendaatacado.com.br/produto/fermento-em-po-quimico-nita-2kg-29993"])
    const html = `
      <h1>Fermento em Pó Químico Nita 2kg</h1>
      <meta itemProp="price" content="71.59"/>
      <meta itemProp="sku" content="000000000000980349-UN"/>
    `
    expect(extrairOfertaTenda(html, "https://www.tendaatacado.com.br/produto/fermento")?.precoCentavos).toBe(7159)
  })

  it("nunca chama /busca?q= nem region_id", async () => {
    const fetchFn = vi.fn(async (url: string) => {
      if (url.includes("/busca?q=") || url.includes("region_id=")) {
        throw new Error(`rota proibida: ${url}`)
      }
      return new Response("<loc>https://www.tendaatacado.com.br/produto/arroz-5kg</loc>", { status: 200 })
    })
    await expect(adaptadorTenda.listarUrls(async (url) => {
      fetchFn(url)
      if (String(url).includes("/public/branch/zip/")) {
        return new Response(JSON.stringify([{ id: 7, name: "Salto", address: { city: "Salto", addressLine1: "Rodovia da Convenção" } }]), { status: 200 })
      }
      return new Response("<loc>https://www.tendaatacado.com.br/produto/arroz-5kg</loc>", { status: 200 })
    })).resolves.toEqual(["https://www.tendaatacado.com.br/produto/arroz-5kg"])
    expect(fetchFn.mock.calls.every(([url]) => !String(url).includes("/busca?q="))).toBe(true)
    await expect(adaptadorTenda.lerOfertas(fetchFn, "https://www.tendaatacado.com.br/busca?q=arroz")).rejects.toThrow(/robots/)
  })
})
