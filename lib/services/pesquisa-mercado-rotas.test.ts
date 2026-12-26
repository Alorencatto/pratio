import { describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  contexto: vi.fn(),
  ler: vi.fn(),
  salvar: vi.fn(),
  pesquisar: vi.fn(),
}))

vi.mock("@/lib/tenant/guards", () => ({ exigirContextoDoTenantNaApi: mocks.contexto }))
vi.mock("@/lib/services/configuracao-pesquisa-mercado", () => ({
  lerConfiguracaoPesquisaMercado: mocks.ler,
  salvarConfiguracaoPesquisaMercado: mocks.salvar,
}))
vi.mock("@/lib/services/plataforma/pesquisar-precos-mercado", () => ({ pesquisarPrecosMercado: mocks.pesquisar }))
vi.mock("@/lib/auth/rate-limit", () => ({ limitar: () => ({ ok: true }) }))
vi.mock("@/lib/auth/csrf", () => ({ verificarOrigem: vi.fn() }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: vi.fn() }))

import { PUT } from "@/app/api/v1/compras/configuracao/route"
import { POST } from "@/app/api/v1/compras/pesquisa/route"

const contextoDaUrl = { params: Promise.resolve({}) }
const config = { mercados: ["TENDA"], cep: "13324240", alimentos: ["Arroz"], usarIa: true }

function requisicao(metodo: string, dados: object) {
  return new Request("http://localhost/api/v1/compras/pesquisa", {
    method: metodo,
    body: JSON.stringify(dados),
  })
}

describe("configuração e pesquisa de mercado", () => {
  it("grava as preferências no tenant da sessão e normaliza o CEP", async () => {
    mocks.contexto.mockResolvedValue({ tenantId: "cozinha-da-sessao" })
    mocks.salvar.mockResolvedValue(config)
    const resposta = await PUT(requisicao("PUT", { ...config, cep: "13324-240", tenantId: "outro" }), contextoDaUrl)
    expect(resposta.status).toBe(200)
    expect(mocks.salvar).toHaveBeenCalledWith("cozinha-da-sessao", config)
  })

  it("usa as preferências da sessão e só aplica os alimentos padrão em uma busca vazia", async () => {
    mocks.contexto.mockResolvedValue({ tenantId: "cozinha-da-sessao" })
    mocks.ler.mockResolvedValue(config)
    mocks.pesquisar.mockResolvedValue({ mercados: [], itens: [] })
    expect((await POST(requisicao("POST", { tenantId: "outro" }), contextoDaUrl)).status).toBe(200)
    expect(mocks.ler).toHaveBeenLastCalledWith("cozinha-da-sessao")
    expect(mocks.pesquisar).toHaveBeenLastCalledWith(config)
    await POST(requisicao("POST", { alimentos: ["Açúcar"], usarIa: false }), contextoDaUrl)
    expect(mocks.pesquisar).toHaveBeenLastCalledWith({ ...config, alimentos: ["Açúcar"] })
  })
})
