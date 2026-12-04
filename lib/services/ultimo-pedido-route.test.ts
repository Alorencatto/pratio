import { expect, it, vi } from "vitest"
import { GET } from "@/app/api/v1/clientes/[id]/ultimo-pedido/route"

const { findFirst, prismaDoTenant } = vi.hoisted(() => {
  const findFirst = vi.fn()
  return { findFirst, prismaDoTenant: vi.fn(() => ({ pedido: { findFirst } })) }
})

vi.mock("@/lib/tenant/prisma-tenant", () => ({ prismaDoTenant }))
vi.mock("@/lib/tenant/guards", () => ({
  exigirContextoDoTenantNaApi: async () => ({ tenantId: "tenant-da-sessao" }),
}))

it("RF-412 consulta o último pedido do cliente pelo tenant da sessão", async () => {
  findFirst.mockResolvedValue(null)
  const resposta = await GET(
    new Request("http://localhost/api/v1/clientes/externo/ultimo-pedido?tenantId=outro"),
    { params: Promise.resolve({ id: "externo" }) },
  )
  expect(prismaDoTenant).toHaveBeenCalledWith("tenant-da-sessao")
  expect(findFirst).toHaveBeenCalledWith(expect.objectContaining({
    where: { clienteId: "externo" },
    orderBy: { numero: "desc" },
  }))
  expect(await resposta.json()).toBeNull()
})
