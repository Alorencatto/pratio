import { beforeEach, describe, expect, it, vi } from "vitest"

import { GET as individual } from "@/app/api/v1/pedidos/[id]/etiqueta-pdf/route"
import { GET as lote } from "@/app/api/v1/pedidos/etiquetas-pdf/route"
import { obterContexto } from "@/lib/auth/contexto"
import { gerarEtiquetasDePedido } from "./etiquetas-de-pedido"

vi.mock(import("@/lib/auth/contexto"), async (importar) => ({
  ...await importar(),
  obterContexto: vi.fn(),
}))
vi.mock(import("./etiquetas-de-pedido"), async (importar) => ({
  ...await importar(),
  gerarEtiquetasDePedido: vi.fn(),
}))

const sessao = {
  userId: "usuario", nome: "Maria", email: "maria@example.com", emailVerificado: true,
  sessaoId: "sessao", superAdmin: false, tenantId: "tenant-da-sessao",
  papel: "COZINHA" as const, modulos: [],
}
const base = "http://localhost/api/v1/pedidos"

describe("RF-506 · API de etiquetas", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(obterContexto).mockResolvedValue(sessao)
    vi.mocked(gerarEtiquetasDePedido).mockResolvedValue(new ArrayBuffer(4))
  })

  it("usa o tenant da sessão na impressão individual, sem exigir Nutrição", async () => {
    const resposta = await individual(new Request(`${base}/pedido/etiqueta-pdf?tenantId=outro&formato=a4`), { params: Promise.resolve({ id: "pedido" }) })
    expect(resposta.status).toBe(200)
    expect(resposta.headers.get("cache-control")).toBe("private, no-store")
    expect(gerarEtiquetasDePedido).toHaveBeenCalledWith(sessao, "a4", { id: "pedido" })
  })

  it("usa o tenant da sessão no lote e entrega os filtros validados ao serviço", async () => {
    const resposta = await lote(new Request(`${base}/etiquetas-pdf?tenantId=outro&data=2026-12-07&tipoEntrega=ENTREGA&status=PRONTO`), { params: Promise.resolve({}) })
    expect(resposta.status).toBe(200)
    expect(gerarEtiquetasDePedido).toHaveBeenCalledWith(sessao, "termica", { data: "2026-12-07", tipoEntrega: "ENTREGA", status: "PRONTO" })
  })

  it("rejeita sessão sem permissão antes de consultar os pedidos", async () => {
    vi.mocked(obterContexto).mockResolvedValue({ ...sessao, papel: null })
    expect((await lote(new Request(`${base}/etiquetas-pdf`), { params: Promise.resolve({}) })).status).toBe(403)
    expect(gerarEtiquetasDePedido).not.toHaveBeenCalled()
  })
})
