import { expect, it, vi } from "vitest"
import { POST } from "@/app/api/v1/recorrencias/route"

import type * as Recorrencias from "@/lib/services/recorrencias"

const { alterar, contexto } = vi.hoisted(() => ({
  alterar: vi.fn(async () => ({ id: "regra" })),
  contexto: vi.fn(async () => ({ tenantId: "tenant-da-sessao", userId: "operador" })),
}))
vi.mock("@/lib/http/rota", () => ({
  rota: (handler: (ctx: { corpo: unknown }) => Promise<Response>) =>
    async (request: Request) => handler({ corpo: await request.json() }),
}))
vi.mock("@/lib/tenant/guards", () => ({ exigirContextoDoTenantNaApi: contexto }))
vi.mock("@/lib/services/recorrencias", async importar => ({
  ...await importar<typeof Recorrencias>(),
  alterarRecorrencia: alterar,
}))

it("RF-411 usa apenas o tenant autenticado para alterar a recorrência", async () => {
  await POST(new Request("http://localhost/api/v1/recorrencias", {
    method: "POST",
    body: JSON.stringify({ acao: "pular", id: "regra", data: "2026-12-09", tenantId: "outro" }),
  }), { params: Promise.resolve({}) })
  expect(contexto).toHaveBeenCalledWith(["DONO", "GERENTE", "ATENDENTE"])
  expect(alterar).toHaveBeenCalledWith("tenant-da-sessao", "operador", { acao: "pular", id: "regra", data: "2026-12-09" })
})
