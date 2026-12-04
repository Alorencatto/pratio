import { expect, it, vi } from "vitest"
import { POST } from "@/app/api/v1/insumos/importacao/rotulo/route"

const { importar } = vi.hoisted(() => ({ importar: vi.fn() }))
vi.mock("@/lib/auth/csrf", () => ({ verificarOrigem: vi.fn() }))
vi.mock("@/lib/tenant/guards", () => ({
  exigirContextoDoTenantNaApi: async () => ({
    tenantId: "tenant-da-sessao", userId: "usuario", modulos: ["NUTRICAO"],
  }),
}))
vi.mock("@/lib/services/ia/importar-rotulo", () => ({ importarInsumoPorRotulo: importar }))

it("cadastra a foto com o nome informado e o tenant da sessão", async () => {
  importar.mockResolvedValue({ id: "insumo" })
  const form = new FormData()
  form.set("nome", "  Farinha  ")
  form.set("imagem", new File(["foto"], "rotulo.png", { type: "image/png" }))
  form.set("tenantId", "outro")
  const resposta = await POST(new Request("http://localhost/api/v1/insumos/importacao/rotulo", {
    method: "POST", body: form,
  }), { params: Promise.resolve({}) })

  expect(resposta.status).toBe(201)
  expect(importar).toHaveBeenCalledWith("tenant-da-sessao", "usuario", "Farinha", expect.any(File))
  expect(await resposta.json()).toEqual({ id: "insumo" })
})
