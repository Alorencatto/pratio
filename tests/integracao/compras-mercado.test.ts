import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as GET_COMPARATIVO } from "@/app/api/v1/compras/comparativo/route"
import { PUT as PUT_LIGACAO } from "@/app/api/v1/compras/ligacoes/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { garantirFontesDeSalto } from "@/lib/services/plataforma/fontes-mercado"
import { gravarOfertaDeMercado } from "@/lib/services/plataforma/gravar-oferta-mercado"
import { executarColetaDeMercados } from "@/lib/services/plataforma/coleta-mercados"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO" as string, modulos: [] as string[] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

function requisicao(method: string, path: string, corpo?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL(path, origem), {
    method,
    headers: { Origin: origem, "Content-Type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  })
}

describe("monitor de preços (#224)", () => {
  let tenantA: string
  let tenantB: string
  let insumoA: string
  let userA: string

  beforeEach(async () => {
    await limparBanco()
    const a = await criarTenantDeTeste("Mercado A")
    const b = await criarTenantDeTeste("Mercado B")
    tenantA = a.tenant.id
    tenantB = b.tenant.id
    userA = a.user.id
    const insumo = await prisma.insumo.create({
      data: {
        tenantId: tenantA,
        nome: "Farinha de trigo",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 890,
        custoPorUnidadeBaseCentavos: 0.89,
      },
    })
    insumoA = insumo.id
    await prisma.insumo.create({
      data: {
        tenantId: tenantB,
        nome: "Farinha B",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 1000,
        custoPorUnidadeBaseCentavos: 1,
      },
    })
    Object.assign(sessao, { tenantId: tenantA, userId: userA, papel: "DONO", modulos: [] })
  })

  afterAll(() => prisma.$disconnect())

  it("grava catálogo global sem tenantId e não altera o custo do insumo", async () => {
    const fontes = await garantirFontesDeSalto()
    const fonte = fontes[0]!
    const coleta = await prisma.coletaMercado.create({
      data: { fonteId: fonte.id, filaUrls: [], status: "CONCLUIDA" },
    })
    await gravarOfertaDeMercado(fonte.id, coleta.id, {
      codigoExterno: "farinha-1kg",
      nome: "Farinha de trigo 1kg",
      url: "https://exemplo.local/farinha",
      precoCentavos: 790,
    })

    const produto = await prisma.produtoMercado.findFirstOrThrow({ where: { codigoExterno: "farinha-1kg" } })
    expect("tenantId" in produto).toBe(false)
    const insumo = await prisma.insumo.findFirstOrThrow({ where: { id: insumoA } })
    expect(insumo.embalagemPrecoCentavos).toBe(890)
    expect(await prisma.insumoPrecoHistorico.count({ where: { insumoId: insumoA } })).toBe(0)
  })

  it("isola ligação e comparativo entre tenants e bloqueia a Cozinha", async () => {
    const fontes = await garantirFontesDeSalto()
    const fonte = fontes.find((item) => item.codigo === "PAGUE_MENOS")!
    const coleta = await prisma.coletaMercado.create({ data: { fonteId: fonte.id, filaUrls: [] } })
    await gravarOfertaDeMercado(fonte.id, coleta.id, {
      codigoExterno: "farinha-5kg",
      nome: "Farinha de trigo 5kg",
      url: "https://exemplo.local/farinha-5kg",
      precoCentavos: 3950,
    })
    const produto = await prisma.produtoMercado.findFirstOrThrow({ where: { codigoExterno: "farinha-5kg" } })

    const comparativoPendente = await GET_COMPARATIVO(requisicao("GET", "/api/v1/compras/comparativo"), { params: Promise.resolve({}) })
    const corpoPendente = await comparativoPendente.json()
    const mercadoPendente = corpoPendente.itens[0].mercados.find((item: { codigo: string }) => item.codigo === "PAGUE_MENOS")
    expect(mercadoPendente).toMatchObject({ status: "PENDENTE", comparavel: true, produtoNome: "Farinha de trigo 5kg" })

    const salvar = await PUT_LIGACAO(
      requisicao("PUT", "/api/v1/compras/ligacoes", {
        insumoId: insumoA,
        fonteId: fonte.id,
        produtoId: produto.id,
        status: "CONFIRMADO",
      }),
      { params: Promise.resolve({}) },
    )
    expect(salvar.status).toBe(200)

    const comparativoA = await GET_COMPARATIVO(requisicao("GET", "/api/v1/compras/comparativo"), { params: Promise.resolve({}) })
    expect(comparativoA.status).toBe(200)
    const corpoA = await comparativoA.json()
    expect(corpoA.itens).toHaveLength(1)
    expect(corpoA.itens[0].nome).toBe("Farinha de trigo")
    const mercado = corpoA.itens[0].mercados.find((item: { codigo: string }) => item.codigo === "PAGUE_MENOS")
    expect(mercado.comparavel).toBe(true)

    Object.assign(sessao, { tenantId: tenantB, papel: "DONO" })
    const comparativoB = await GET_COMPARATIVO(requisicao("GET", "/api/v1/compras/comparativo"), { params: Promise.resolve({}) })
    const corpoB = await comparativoB.json()
    expect(corpoB.itens.map((item: { nome: string }) => item.nome)).toEqual(["Farinha B"])
    expect(corpoB.itens[0].mercados.every((item: { status?: string }) => item.status !== "CONFIRMADO")).toBe(true)

    Object.assign(sessao, { tenantId: tenantA, papel: "COZINHA" })
    const bloqueado = await GET_COMPARATIVO(requisicao("GET", "/api/v1/compras/comparativo"), { params: Promise.resolve({}) })
    expect(bloqueado.status).toBe(403)
  })

  it("lista todas as marcas ou filtra pela marca escrita sem gravar Insumo nem InsumoPrecoHistorico (#227)", async () => {
    const fontes = await garantirFontesDeSalto()
    const pm = fontes.find((item) => item.codigo === "PAGUE_MENOS")!
    const sv = fontes.find((item) => item.codigo === "SAO_VICENTE")!
    const td = fontes.find((item) => item.codigo === "TENDA")!
    const coletaPm = await prisma.coletaMercado.create({ data: { fonteId: pm.id, filaUrls: [] } })
    const coletaSv = await prisma.coletaMercado.create({ data: { fonteId: sv.id, filaUrls: [] } })
    const coletaTd = await prisma.coletaMercado.create({ data: { fonteId: td.id, filaUrls: [] } })

    await gravarOfertaDeMercado(pm.id, coletaPm.id, {
      codigoExterno: "db-1kg-pm",
      nome: "Farinha de Trigo Dona Benta Tradicional 1kg",
      url: "https://exemplo.local/db-1kg-pm",
      precoCentavos: 499,
    })
    await gravarOfertaDeMercado(pm.id, coletaPm.id, {
      codigoExterno: "fv-1kg-pm",
      nome: "Farinha de Trigo Integral Famiglia Venturelli 1kg",
      url: "https://exemplo.local/fv-1kg-pm",
      precoCentavos: 629,
    })
    await gravarOfertaDeMercado(pm.id, coletaPm.id, {
      codigoExterno: "lactea-pm",
      nome: "Farinha Láctea Nestlé Tradicional 210g",
      url: "https://exemplo.local/lactea-pm",
      precoCentavos: 890,
    })
    await gravarOfertaDeMercado(sv.id, coletaSv.id, {
      codigoExterno: "db-5kg-sv",
      nome: "Farinha de Trigo Dona Benta Tradicional 5kg",
      url: "https://exemplo.local/db-5kg-sv",
      precoCentavos: 2295,
    })
    await gravarOfertaDeMercado(td.id, coletaTd.id, {
      codigoExterno: "nita-25kg-td",
      nome: "Farinha de Trigo Especial Nita 25Kg",
      url: "https://exemplo.local/nita-25kg-td",
      precoCentavos: 9489,
    })

    const produtoConfirmado = await prisma.produtoMercado.findFirstOrThrow({ where: { codigoExterno: "fv-1kg-pm" } })
    await PUT_LIGACAO(
      requisicao("PUT", "/api/v1/compras/ligacoes", {
        insumoId: insumoA,
        fonteId: pm.id,
        produtoId: produtoConfirmado.id,
        status: "CONFIRMADO",
      }),
      { params: Promise.resolve({}) },
    )

    const semMarcaResp = await GET_COMPARATIVO(requisicao("GET", "/api/v1/compras/comparativo"), { params: Promise.resolve({}) })
    const semMarca = await semMarcaResp.json()
    expect(semMarca.itens.map((item: { produtoNome: string }) => item.produtoNome)).toEqual([
      "Farinha de Trigo Integral Famiglia Venturelli 1kg",
      "Farinha de Trigo Dona Benta Tradicional 1kg",
      "Farinha de Trigo Dona Benta Tradicional 5kg",
      "Farinha de Trigo Especial Nita 25Kg",
    ])
    expect(semMarca.itens[0].confirmada).toBe(true)
    expect(semMarca.itens[1].confirmada).toBe(false)

    const comMarcaResp = await GET_COMPARATIVO(
      requisicao("GET", "/api/v1/compras/comparativo?marca=dona+benta"),
      { params: Promise.resolve({}) },
    )
    const comMarca = await comMarcaResp.json()
    expect(comMarca.itens.map((item: { produtoNome: string }) => item.produtoNome)).toEqual([
      "Farinha de Trigo Dona Benta Tradicional 1kg",
      "Farinha de Trigo Dona Benta Tradicional 5kg",
    ])
    const tendaSemDonaBenta = comMarca.itens[0].mercados.find((m: { codigo: string }) => m.codigo === "TENDA")
    expect(tendaSemDonaBenta.preco).toBeNull()

    const vazioResp = await GET_COMPARATIVO(
      requisicao("GET", "/api/v1/compras/comparativo?marca=marca-que-nao-existe"),
      { params: Promise.resolve({}) },
    )
    const vazio = await vazioResp.json()
    expect(vazio.itens).toEqual([])

    const insumoDepois = await prisma.insumo.findFirstOrThrow({ where: { id: insumoA } })
    expect(insumoDepois.embalagemPrecoCentavos).toBe(890)
    expect(Number(insumoDepois.custoPorUnidadeBaseCentavos)).toBe(0.89)
    expect(await prisma.insumoPrecoHistorico.count({ where: { insumoId: insumoA } })).toBe(0)
    const ligacaoDepois = await prisma.ligacaoInsumoMercado.findFirstOrThrow({
      where: { tenantId: tenantA, insumoId: insumoA, fonteId: pm.id },
    })
    expect(ligacaoDepois.status).toBe("CONFIRMADO")
    expect(ligacaoDepois.produtoId).toBe(produtoConfirmado.id)
  })

  it("coleta com fixture não escreve preço de insumo e isola falha de um mercado", async () => {
    const fetchFn = async (url: string) => {
      if (String(url).includes("tendaatacado") || String(url).includes("api.tendaatacado")) {
        return new Response("bloqueado", { status: 403 })
      }
      if (String(url).includes("superpaguemenos.com.br/sitemap.xml")) {
        return new Response("https://www.superpaguemenos.com.br/sitemap/product-0.xml", { status: 200 })
      }
      if (String(url).includes("sitemap/product-0.xml")) {
        return new Response("https://www.superpaguemenos.com.br/farinha-1kg/p", { status: 200 })
      }
      if (String(url).includes("/farinha-1kg/p")) {
        return new Response(
          `<meta property="og:title" content="Farinha 1kg"/><meta property="product:price:amount" content="8.90"/><script>"sku":"f1"</script>`,
          { status: 200 },
        )
      }
      if (String(url).includes("svicente")) {
        return new Response(
          `<search-card-grid products="[{&quot;id&quot;:&quot;1&quot;,&quot;productName&quot;:&quot;Farinha 1kg&quot;,&quot;price&quot;:{&quot;sales&quot;:{&quot;value&quot;:7.5}}}]"></search-card-grid>`,
          { status: 200 },
        )
      }
      return new Response("ok", { status: 200 })
    }

    const resultado = await executarColetaDeMercados({ origem: "manual", fetchFn, pausaMs: 0, orcamentoMs: 20_000 })
    expect(resultado.resultados.find((item) => item.codigo === "TENDA")?.acao).toBe("falhou")
    expect(resultado.resultados.find((item) => item.codigo === "PAGUE_MENOS")?.concluida).toBe(true)
    const insumo = await prisma.insumo.findFirstOrThrow({ where: { id: insumoA } })
    expect(insumo.embalagemPrecoCentavos).toBe(890)
    expect(await prisma.produtoMercado.count()).toBeGreaterThan(0)
  })
})
