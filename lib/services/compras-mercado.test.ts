import { beforeEach, describe, expect, it, vi } from "vitest"

const findMany = vi.fn()
const mercadoFindMany = vi.fn()

vi.mock("@/lib/tenant/prisma-tenant", () => ({
  prismaDoTenant: (tenantId: string) => {
    prismaDoTenantMock(tenantId)
    return {
      insumo: { findMany },
      mercadoFonte: { findMany: mercadoFindMany },
    }
  },
}))

const prismaDoTenantMock = vi.fn()

describe("listarComparativoDeMercado", () => {
  beforeEach(() => {
    findMany.mockReset()
    mercadoFindMany.mockReset()
    prismaDoTenantMock.mockReset()
    findMany.mockResolvedValue([])
    mercadoFindMany.mockResolvedValue([])
  })

  it("consulta o comparativo com o tenantId da sessão", async () => {
    const { listarComparativoDeMercado } = await import("./compras-mercado")
    await listarComparativoDeMercado("tenant-sessao", { economia: "false", limite: 15 })
    expect(prismaDoTenantMock).toHaveBeenCalledWith("tenant-sessao")
    expect(prismaDoTenantMock).not.toHaveBeenCalledWith("outro-tenant")
  })
})
