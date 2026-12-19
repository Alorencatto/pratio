import { expect, it, vi } from "vitest"
import { GET } from "@/app/api/cron/recorrencias/route"

const { registrar, gerar, segredo } = vi.hoisted(() => ({
  registrar: vi.fn(async () => undefined),
  gerar: vi.fn(async () => ({ gerados: 1, falhas: 0 })),
  segredo: "a".repeat(32),
}))

vi.mock("@/lib/http/rota", () => ({
  rota: (handler: (ctx: { request: Request }) => Promise<Response>) =>
    async (request: Request) => {
      try {
        return await handler({ request })
      } catch (erro) {
        const status = erro && typeof erro === "object" && "status" in erro ? Number((erro as { status: number }).status) : 500
        return new Response(JSON.stringify({ error: "nao" }), { status })
      }
    },
}))
vi.mock("@/lib/config/env", () => ({ env: () => ({ CRON_SECRET: segredo }) }))
vi.mock("@/lib/services/plataforma/execucoes-cron", () => ({
  CRON_RECORRENCIAS: "recorrencias",
  registrarExecucaoCron: registrar,
}))
vi.mock("@/lib/services/plataforma/gerar-pedidos-recorrentes", () => ({ gerarPedidosRecorrentes: gerar }))

it("registra 401 quando o cron chega sem o segredo", async () => {
  const resposta = await GET(new Request("http://localhost/api/cron/recorrencias"), { params: Promise.resolve({}) })
  expect(resposta.status).toBe(401)
  expect(registrar).toHaveBeenCalledWith("recorrencias", "NAO_AUTORIZADO")
  expect(gerar).not.toHaveBeenCalled()
})

it("gera uma vez e registra o resultado quando o segredo confere", async () => {
  const resposta = await GET(new Request("http://localhost/api/cron/recorrencias", {
    headers: { authorization: `Bearer ${segredo}` },
  }), { params: Promise.resolve({}) })
  expect(resposta.status).toBe(200)
  expect(gerar).toHaveBeenCalledOnce()
  expect(registrar).toHaveBeenCalledWith("recorrencias", "OK", { gerados: 1, falhas: 0 })
})
