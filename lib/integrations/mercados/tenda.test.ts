import { readFileSync } from "node:fs"
import path from "node:path"

import { describe, expect, it, vi } from "vitest"

import { adaptadorTenda, extrairOfertaTenda, extrairUrlsSitemapTenda, tendaExigeCepParaPreco } from "./tenda"

const FIXTURES_TENDA = path.resolve(import.meta.dirname, "../../../tests/fixtures/mercados")
const fixtureTenda = (nome: string) => readFileSync(path.join(FIXTURES_TENDA, nome), "utf8")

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

  it("confirma a oferta pública de lojas pelo CEP configurado antes de ler o catálogo", async () => {
    const buscar = vi.fn(async (url: string) => new Response(
      url.includes("/zip/") ? JSON.stringify([{ id: 7 }]) : "<loc>https://www.tendaatacado.com.br/produto/arroz-5kg</loc>",
    ))
    await expect(adaptadorTenda.listarUrls(buscar, "18010000")).resolves.toHaveLength(1)
    expect(buscar.mock.calls[0]?.[0]).toContain("/zip/18010000")
  })

  it("lê preço e completa o tamanho pela página pública (JSON-LD)", () => {
    const oferta = extrairOfertaTenda(
      fixtureTenda("tenda-produto.html"),
      "https://www.tendaatacado.com.br/produto/achocolatado-nescau-2-0-123",
    )
    expect(oferta).toMatchObject({
      codigoExterno: "tenda-nescau",
      nome: "Achocolatado em Pó Nescau 2.0",
      precoCentavos: 999,
      tamanhoPagina: "400 g",
    })
  })

  it("reconhece a página que exige CEP e não tenta contornar", async () => {
    const html = fixtureTenda("tenda-exige-cep.html")
    expect(tendaExigeCepParaPreco(html)).toBe(true)
    await expect(
      adaptadorTenda.lerOfertas(
        async () => new Response(html, { status: 200 }),
        "https://www.tendaatacado.com.br/produto/leite-fermentado-yakult-123",
      ),
    ).rejects.toThrow(/CEP/)
  })
})
