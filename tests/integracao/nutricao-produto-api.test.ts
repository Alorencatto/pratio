import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET, POST } from "@/app/api/v1/produtos/[id]/nutricao/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { importarLoteNutricional } from "@/lib/services/plataforma/importacao-nutricional"
import { loteNutricionalSintetico } from "@/tests/fixtures/importacao-nutricional"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "DONO", modulos: ["NUTRICAO"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

function requisicao(method: string, path: string) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL(path, origem), { method, headers: { Origin: origem } })
}

describe("API nutricional do produto (RF-1001)", () => {
  let tenantA: string
  let tenantB: string
  let produtoA: string

  beforeEach(async () => {
    await limparBanco()
    const a = await criarTenantDeTeste("Produto A")
    const b = await criarTenantDeTeste("Produto B")
    tenantA = a.tenant.id
    tenantB = b.tenant.id
    const importado = await importarLoteNutricional(loteNutricionalSintetico, { checksumCalculado: loteNutricionalSintetico.fonte.checksum })
    const insumo = await prisma.insumo.create({
      data: { tenantId: tenantA, nome: "Ingrediente API", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1, alimentoReferenciaId: importado.alimentoIds[0], fatorCorrecao: 1, fatorCoccao: 1 },
    })
    const produto = await prisma.produto.create({ data: { tenantId: tenantA, nome: "Produto API", precoVendaCentavos: 1000, pesoLiquidoG: 100, porcoesPorEmbalagem: 1 } })
    await prisma.produtoItem.create({ data: { tenantId: tenantA, produtoId: produto.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    produtoA = produto.id
    Object.assign(sessao, { tenantId: tenantA, userId: a.user.id, papel: "DONO", modulos: ["NUTRICAO"] })
  })

  afterAll(() => prisma.$disconnect())

  it("recalcula para Dono/Gerente, lê sem vazar preço e isola tenant", async () => {
    const params = { params: Promise.resolve({ id: produtoA }) }
    expect((await POST(requisicao("POST", `/api/v1/produtos/${produtoA}/nutricao`), params)).status).toBe(200)
    const leitura = await GET(requisicao("GET", `/api/v1/produtos/${produtoA}/nutricao`), params)
    expect(leitura.status).toBe(200)
    const corpo = await leitura.json()
    expect(corpo.estado).toBe("INCOMPLETO")
    expect(corpo.nutrientes).toEqual(expect.arrayContaining([
      expect.objectContaining({ chave: "vitamina_b12", estado: "TRACO", valorPorPorcao: "0.000" }),
      expect.objectContaining({ chave: "sodio", estado: "DESCONHECIDO", valorPorPorcao: null }),
    ]))
    expect(corpo.nutrientes[0]).not.toHaveProperty("precoVendaCentavos")
    expect(leitura.headers.get("Cache-Control")).toBe("private, no-store")

    sessao.papel = "GERENTE"
    expect((await POST(requisicao("POST", `/api/v1/produtos/${produtoA}/nutricao`), params)).status).toBe(200)
    sessao.papel = "COZINHA"
    expect((await POST(requisicao("POST", `/api/v1/produtos/${produtoA}/nutricao`), params)).status).toBe(403)
    expect((await GET(requisicao("GET", `/api/v1/produtos/${produtoA}/nutricao`), params)).status).toBe(200)

    sessao.tenantId = tenantB
    expect((await GET(requisicao("GET", `/api/v1/produtos/${produtoA}/nutricao`), params)).status).toBe(404)
  })

  it("exige o módulo NUTRICAO", async () => {
    sessao.modulos = []
    const params = { params: Promise.resolve({ id: produtoA }) }
    expect((await GET(requisicao("GET", `/api/v1/produtos/${produtoA}/nutricao`), params)).status).toBe(403)
    expect((await POST(requisicao("POST", `/api/v1/produtos/${produtoA}/nutricao`), params)).status).toBe(403)
  })
})
