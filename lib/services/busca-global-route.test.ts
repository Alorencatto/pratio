import { expect, it, vi } from "vitest"

import { GET } from "@/app/api/v1/busca/route"

const { buscarNoPainel, contexto } = vi.hoisted(() => ({
  buscarNoPainel: vi.fn(async () => ({ pedidos: [], clientes: [], produtos: [] })),
  contexto: vi.fn(async () => ({ tenantId: "tenant-da-sessao", papel: "COZINHA", userId: "u1" })),
}))

vi.mock("@/lib/http/rota", () => ({
  rota: (handler: (ctx: { request: Request }) => Promise<Response>) =>
    async (request: Request) => handler({ request }),
}))
vi.mock("@/lib/tenant/guards", () => ({ exigirContextoDoTenantNaApi: contexto }))
vi.mock("@/lib/services/busca-global", () => ({ buscarNoPainel }))

it("RF-512 busca pelo tenant e pelo papel da sessão, ignorando tenant na query", async () => {
  const resposta = await GET(
    new Request("http://localhost/api/v1/busca?q=maria&tenantId=outro"),
    { params: Promise.resolve({}) },
  )
  expect(contexto).toHaveBeenCalledWith()
  expect(buscarNoPainel).toHaveBeenCalledWith("tenant-da-sessao", "COZINHA", "maria")
  expect(resposta.status).toBe(200)
  expect(await resposta.json()).toEqual({ pedidos: [], clientes: [], produtos: [] })
})
