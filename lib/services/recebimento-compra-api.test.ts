import { beforeEach, describe, expect, it, vi } from "vitest"
import { GET } from "@/app/api/v1/compras/[id]/route"
import { POST as receber } from "@/app/api/v1/compras/[id]/recebimento/route"
import { POST as cancelar } from "@/app/api/v1/compras/[id]/cancelamento/route"
import { POST as registrar } from "@/app/api/v1/compras/route"
import { naoEncontrado } from "@/lib/http/erros"

const servico = vi.hoisted(() => ({
  obterCompra: vi.fn(), receberCompra: vi.fn(), cancelarCompra: vi.fn(),
  registrarCompraDaLista: vi.fn(),
}))
vi.mock("@/lib/services/compras-registradas", () => servico)
vi.mock("@/lib/tenant/guard-estoque", () => ({
  exigirCompraNaApi: async () => ({ tenantId: "sessao", userId: "operador" }),
}))
vi.mock("@/lib/auth/csrf", () => ({ verificarOrigem: () => undefined }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => null }))

const proposta = { itens: [{
  insumoId: "insumo", quantidadeRecebida: "1", precoRecebidoCentavos: 500, motivoDivergencia: "",
}] }

function req(method: string, corpo?: unknown) {
  return new Request("http://localhost/api/v1/compras/compra", { method, body: JSON.stringify(corpo) })
}

describe("RF-808 rotas de recebimento", () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })
  it("restringe leitura, confirmação e cancelamento ao tenant da sessão", async () => {
    const params = { params: Promise.resolve({ id: "compra" }) }
    for (const mock of [servico.obterCompra, servico.receberCompra, servico.cancelarCompra]) {
      mock.mockRejectedValue(naoEncontrado("Compra"))
    }
    expect((await GET(req("GET"), params)).status).toBe(404)
    expect((await receber(req("POST", { ...proposta, tenantId: "outro" }), params)).status).toBe(404)
    expect((await cancelar(req("POST", { tenantId: "outro" }), params)).status).toBe(404)
    expect(servico.obterCompra).toHaveBeenCalledWith("sessao", "compra")
    expect(servico.receberCompra).toHaveBeenCalledWith("sessao", "operador", "compra", proposta)
    expect(servico.cancelarCompra).toHaveBeenCalledWith("sessao", "operador", "compra")
  })

  it("usa a sessão também no lançamento pela lista de compras", async () => {
    const dados = { id: "0a0663f7-7bd0-4ac4-938a-e9f4ee22f22e", listaComprasId: "lista", data: "2026-12-04", itensDaLista: ["item"] }
    servico.registrarCompraDaLista.mockResolvedValue({ repetida: false })
    expect((await registrar(req("POST", { ...dados, tenantId: "outro" }), { params: Promise.resolve({}) })).status).toBe(201)
    expect(servico.registrarCompraDaLista).toHaveBeenCalledWith("sessao", "operador", { ...dados, atualizaCusto: false })
  })
})
