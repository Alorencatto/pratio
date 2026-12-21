import { beforeEach, describe, expect, it, vi } from "vitest"

const listaFindMany = vi.fn()
const listaFindFirst = vi.fn()

vi.mock("@/lib/tenant/prisma-tenant", () => ({
  prismaDoTenant: (tenantId: string) => {
    prismaDoTenantMock(tenantId)
    return {
      listaCompras: { findMany: listaFindMany, findFirst: listaFindFirst },
    }
  },
}))

const prismaDoTenantMock = vi.fn()

describe("seleção do comparativo", () => {
  beforeEach(() => {
    listaFindMany.mockReset()
    listaFindFirst.mockReset()
    prismaDoTenantMock.mockReset()
    listaFindMany.mockResolvedValue([])
    listaFindFirst.mockResolvedValue({
      id: "lista-1",
      itens: [{ insumoId: "i1", insumo: { nome: "Farinha de trigo" } }],
    })
  })

  it("lista as listas com o tenantId da sessão", async () => {
    const { listarListasDoComparativo } = await import("./compras-mercado-selecao")
    await listarListasDoComparativo("tenant-sessao")
    expect(prismaDoTenantMock).toHaveBeenCalledWith("tenant-sessao")
    expect(prismaDoTenantMock).not.toHaveBeenCalledWith("outro-tenant")
  })

  it("monta os alimentos da lista no tenant da sessão", async () => {
    const { alimentosDaSelecaoDeCompras } = await import("./compras-mercado-selecao")
    await expect(alimentosDaSelecaoDeCompras("tenant-sessao", { listaId: "lista-1" })).resolves.toEqual([
      "Farinha de trigo",
    ])
    expect(prismaDoTenantMock).toHaveBeenCalledWith("tenant-sessao")
  })
})
