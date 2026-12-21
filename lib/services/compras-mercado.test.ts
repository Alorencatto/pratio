import { beforeEach, describe, expect, it, vi } from "vitest"

const findMany = vi.fn()
const mercadoFindMany = vi.fn()
const produtoFindMany = vi.fn()
const prismaDoTenantMock = vi.fn()

vi.mock("@/lib/tenant/prisma-tenant", () => ({
  prismaDoTenant: (tenantId: string) => {
    prismaDoTenantMock(tenantId)
    return {
      insumo: { findMany },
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
})
