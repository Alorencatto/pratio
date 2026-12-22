import { beforeEach, describe, expect, it, vi } from "vitest"

const findMany = vi.fn()
const insumoUpdate = vi.fn()
const insumoCreate = vi.fn()
const historicoCreate = vi.fn()
const ligacaoUpsert = vi.fn()
const mercadoFindMany = vi.fn()
const produtoFindMany = vi.fn()
const prismaDoTenantMock = vi.fn()

vi.mock("@/lib/tenant/prisma-tenant", () => ({
  prismaDoTenant: (tenantId: string) => {
    prismaDoTenantMock(tenantId)
    return {
      insumo: { findMany, update: insumoUpdate, create: insumoCreate },
      insumoPrecoHistorico: { create: historicoCreate },
      ligacaoInsumoMercado: { upsert: ligacaoUpsert, findMany: vi.fn().mockResolvedValue([]) },
      mercadoFonte: { findMany: mercadoFindMany },
      produtoMercado: { findMany: produtoFindMany },
    }
  },
}))

const DATA_OK = new Date("2026-12-20T12:00:00.000Z")
const DATA_FALHA = new Date("2026-12-21T12:00:00.000Z")
const DATA_OFERTA = new Date("2026-12-21T13:00:00.000Z")

function fonteFalha(override: Record<string, unknown> = {}) {
  return {
    id: "fonte-pm",
    codigo: "PAGUE_MENOS",
    nome: "Super Pague Menos",
    ultimaColetaOkEm: null,
    ultimaFalhaEm: DATA_FALHA,
    ultimoErro:
      "A página pública do mercado não trouxe nome ou preço reconhecível (possível mudança de layout): https://www.superpaguemenos.com.br/x/p",
    ...override,
  }
}

function insumoComLigacao(override: Record<string, unknown> = {}) {
  return {
    id: "insumo-1",
    nome: "Farinha de trigo",
    unidadeBase: "G",
    custoPorUnidadeBaseCentavos: 0.89,
    ligacoesMercado: [],
    ...override,
  }
}

function produtoFarinha(override: Record<string, unknown> = {}) {
  return {
    id: "produto-1",
    fonteId: "fonte-pm",
    nome: "Farinha de trigo 1kg",
    url: "https://exemplo.local/farinha",
    comparavel: true,
    unidadeBase: "G",
    precoCentavos: 790,
    quantidadeBase: 1000,
    tamanhoTexto: "1kg",
    coletadoEm: DATA_OFERTA,
    ...override,
  }
}

describe("listarComparativoDeMercado", () => {
  beforeEach(() => {
    findMany.mockReset()
    insumoUpdate.mockReset()
    insumoCreate.mockReset()
    historicoCreate.mockReset()
    ligacaoUpsert.mockReset()
    mercadoFindMany.mockReset()
    produtoFindMany.mockReset()
    prismaDoTenantMock.mockReset()
    findMany.mockResolvedValue([])
    mercadoFindMany.mockResolvedValue([])
    produtoFindMany.mockResolvedValue([])
  })

  it("consulta o comparativo com o tenantId da sessão", async () => {
    const { listarComparativoDeMercado } = await import("./compras-mercado-comparativo")
    await listarComparativoDeMercado("tenant-sessao", { economia: "false", limite: 15 })
    expect(prismaDoTenantMock).toHaveBeenCalledWith("tenant-sessao")
    expect(prismaDoTenantMock).not.toHaveBeenCalledWith("outro-tenant")
  })

  it("lista no comparativo e nas ligações só as lojas de Salto da interface", async () => {
    const { listarComparativoDeMercado } = await import("./compras-mercado-comparativo")
    const { listarLigacoesDeMercado } = await import("./compras-mercado")
    await listarComparativoDeMercado("tenant-sessao", { economia: "false", limite: 15 })
    await listarLigacoesDeMercado("tenant-sessao", { status: "todos", limite: 15 })
    const filtroSalto = {
      where: { codigo: { in: ["PAGUE_MENOS", "SAO_VICENTE", "TENDA"] } },
      orderBy: { codigo: "asc" },
    }
    expect(mercadoFindMany).toHaveBeenCalledWith(filtroSalto)
    expect(mercadoFindMany.mock.calls.every((chamada) => chamada[0]?.where?.codigo?.in?.includes("SONDA") !== true)).toBe(true)
  })

  it("expõe a falha de parser do mercado com texto claro e sem dados desde a data", async () => {
    const fonte = fonteFalha()
    findMany.mockResolvedValue([insumoComLigacao()])
    mercadoFindMany.mockResolvedValue([fonte])
    const { listarComparativoDeMercado } = await import("./compras-mercado-comparativo")

    const resultado = await listarComparativoDeMercado("tenant-sessao", { economia: "false", limite: 15 })
    expect(resultado.fontes[0]).toMatchObject({
      codigo: "PAGUE_MENOS",
      ultimaFalhaEm: DATA_FALHA.toISOString(),
      ultimoErro: fonte.ultimoErro,
    })
    expect(resultado.itens[0]?.mercados[0]).toMatchObject({
      comparavel: false,
      semDadosDesde: DATA_FALHA.toISOString(),
      aviso: fonte.ultimoErro,
    })
  })

  it("mostra o preço sugerido quando a ligação ainda não foi confirmada", async () => {
    const fonte = fonteFalha({ ultimaFalhaEm: DATA_OK, ultimoErro: "falha antiga" })
    findMany.mockResolvedValue([insumoComLigacao()])
    mercadoFindMany.mockResolvedValue([fonte])
    produtoFindMany.mockResolvedValue([produtoFarinha()])
    const { listarComparativoDeMercado } = await import("./compras-mercado-comparativo")

    const resultado = await listarComparativoDeMercado("tenant-sessao", { economia: "false", limite: 15 })
    expect(prismaDoTenantMock).toHaveBeenCalledWith("tenant-sessao")
    expect(resultado.itens[0]?.mercados[0]).toMatchObject({
      status: "PENDENTE",
      comparavel: true,
      produtoNome: "Farinha de trigo 1kg",
      precoPorUnidadeBaseCentavos: 0.79,
    })
    expect(resultado.itens[0]?.mercados[0]?.aviso).toContain("Confirme na aba Ligações")
    expect(resultado.fontes[0]?.ultimoErro).toBeNull()
  })

  it("mantém sem dados desde a última coleta ok quando a fonte já teve sucesso e falha depois", async () => {
    const fonte = fonteFalha({ ultimaColetaOkEm: DATA_OK })
    findMany.mockResolvedValue([
      insumoComLigacao({
        ligacoesMercado: [
          {
            status: "CONFIRMADO",
            fonteId: fonte.id,
            fonte,
            produto: {
              id: "produto-1",
              nome: "Farinha de trigo 1kg",
              url: "https://exemplo.local/farinha",
              comparavel: false,
              unidadeBase: null,
              precoCentavos: null,
              quantidadeBase: null,
              tamanhoTexto: null,
              coletadoEm: null,
            },
          },
        ],
      }),
    ])
    mercadoFindMany.mockResolvedValue([fonte])
    const { listarComparativoDeMercado } = await import("./compras-mercado-comparativo")

    const resultado = await listarComparativoDeMercado("tenant-sessao", { economia: "false", limite: 15 })
    expect(resultado.itens[0]?.mercados[0]).toMatchObject({
      semDadosDesde: DATA_FALHA.toISOString(),
      comparavel: false,
      preco: null,
      aviso: fonte.ultimoErro,
    })
  })

  it("lista todas as marcas quando Marca está vazia e filtra quando Marca está preenchida, sem gravar Insumo (#227)", async () => {
    const pm = {
      id: "fonte-pm",
      codigo: "PAGUE_MENOS",
      nome: "Super Pague Menos",
      ultimaColetaOkEm: DATA_OFERTA,
      ultimaFalhaEm: null,
      ultimoErro: null,
    }
    const td = {
      id: "fonte-td",
      codigo: "TENDA",
      nome: "Tenda Atacado",
      ultimaColetaOkEm: DATA_OFERTA,
      ultimaFalhaEm: null,
      ultimoErro: null,
    }
    const confirmado = produtoFarinha({
      id: "p-confirmado",
      fonteId: pm.id,
      nome: "Farinha de Trigo Famiglia Venturelli 1kg",
      precoCentavos: 629,
    })
    findMany.mockResolvedValue([
      insumoComLigacao({
        ligacoesMercado: [
          {
            status: "CONFIRMADO",
            fonteId: pm.id,
            produto: confirmado,
          },
        ],
      }),
    ])
    mercadoFindMany.mockResolvedValue([pm, td])
    produtoFindMany.mockResolvedValue([
      confirmado,
      produtoFarinha({
        id: "p-db-1",
        fonteId: pm.id,
        nome: "Farinha de Trigo Dona Benta Tradicional 1kg",
        precoCentavos: 499,
      }),
      produtoFarinha({
        id: "p-db-5",
        fonteId: td.id,
        nome: "Farinha de Trigo Dona Benta Tradicional 5kg",
        precoCentavos: 2295,
        quantidadeBase: 5000,
        tamanhoTexto: "5kg",
      }),
      produtoFarinha({
        id: "p-nita",
        fonteId: td.id,
        nome: "Farinha de Trigo Especial Nita 25Kg",
        precoCentavos: 9489,
        quantidadeBase: 25000,
        tamanhoTexto: "25Kg",
      }),
    ])

    const { listarComparativoDeMercado } = await import("./compras-mercado-comparativo")

    const semMarca = await listarComparativoDeMercado("tenant-sessao", { economia: "false", limite: 15 })
    expect(semMarca.itens.map((item) => item.produtoNome)).toEqual([
      "Farinha de Trigo Famiglia Venturelli 1kg",
      "Farinha de Trigo Dona Benta Tradicional 1kg",
      "Farinha de Trigo Dona Benta Tradicional 5kg",
      "Farinha de Trigo Especial Nita 25Kg",
    ])
    expect(semMarca.itens[0]?.confirmada).toBe(true)
    expect(semMarca.itens[1]?.mercados.find((m) => m.codigo === "TENDA")?.preco).toBeNull()

    const comMarca = await listarComparativoDeMercado("tenant-sessao", {
      marca: "Dona Benta",
      economia: "false",
      limite: 15,
    })
    expect(comMarca.itens.map((item) => item.produtoNome)).toEqual([
      "Farinha de Trigo Dona Benta Tradicional 1kg",
      "Farinha de Trigo Dona Benta Tradicional 5kg",
    ])

    const semResultado = await listarComparativoDeMercado("tenant-sessao", {
      marca: "Marca Inexistente",
      economia: "false",
      limite: 15,
    })
    expect(semResultado.itens).toEqual([])

    expect(insumoUpdate).not.toHaveBeenCalled()
    expect(insumoCreate).not.toHaveBeenCalled()
    expect(historicoCreate).not.toHaveBeenCalled()
    expect(ligacaoUpsert).not.toHaveBeenCalled()
  })

  it("ordena os alimentos pela maior economia entre as linhas visíveis quando economia=true (#227)", async () => {
    const pm = {
      id: "fonte-pm",
      codigo: "PAGUE_MENOS",
      nome: "Super Pague Menos",
      ultimaColetaOkEm: DATA_OFERTA,
      ultimaFalhaEm: null,
      ultimoErro: null,
    }
    findMany.mockResolvedValue([
      insumoComLigacao({ id: "ins-acucar", nome: "Açúcar refinado", custoPorUnidadeBaseCentavos: 0.5 }),
      insumoComLigacao({ id: "ins-farinha", nome: "Farinha de trigo", custoPorUnidadeBaseCentavos: 1 }),
    ])
    mercadoFindMany.mockResolvedValue([pm])
    produtoFindMany.mockResolvedValue([
      produtoFarinha({
        id: "p-acucar",
        fonteId: pm.id,
        nome: "Açúcar Refinado União 1kg",
        precoCentavos: 450,
      }),
      produtoFarinha({
        id: "p-farinha-cara",
        fonteId: pm.id,
        nome: "Farinha de Trigo Famiglia Venturelli 1kg",
        precoCentavos: 950,
      }),
      produtoFarinha({
        id: "p-farinha-barata",
        fonteId: pm.id,
        nome: "Farinha de Trigo Dona Benta Tradicional 1kg",
        precoCentavos: 500,
      }),
    ])

    const { listarComparativoDeMercado } = await import("./compras-mercado-comparativo")
    const resultado = await listarComparativoDeMercado("tenant-sessao", { economia: "true", limite: 15 })

    expect(resultado.itens.map((item) => `${item.nome}:${item.produtoNome}`)).toEqual([
      "Farinha de trigo:Farinha de Trigo Dona Benta Tradicional 1kg",
      "Farinha de trigo:Farinha de Trigo Famiglia Venturelli 1kg",
      "Açúcar refinado:Açúcar Refinado União 1kg",
    ])
  })
})
