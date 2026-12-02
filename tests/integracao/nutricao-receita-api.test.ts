import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET, POST } from "@/app/api/v1/receitas/[id]/nutricao/route"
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

describe("API nutricional da receita (RF-1001)", () => {
  let receitaId: string
  beforeEach(async () => {
    await limparBanco()
    const { tenant, user } = await criarTenantDeTeste("Receita API")
    const importado = await importarLoteNutricional(loteNutricionalSintetico, { checksumCalculado: loteNutricionalSintetico.fonte.checksum })
    const insumo = await prisma.insumo.create({ data: { tenantId: tenant.id, nome: "Ingrediente receita", unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 100, custoPorUnidadeBaseCentavos: 0.1, alimentoReferenciaId: importado.alimentoIds[0] } })
    const receita = await prisma.receita.create({ data: { tenantId: tenant.id, nome: "Receita API", rendimentoQtde: 100, rendimentoUnidade: "G" } })
    await prisma.receitaItem.create({ data: { tenantId: tenant.id, receitaId: receita.id, insumoId: insumo.id, quantidade: 100, unidade: "G" } })
    receitaId = receita.id
    Object.assign(sessao, { tenantId: tenant.id, userId: user.id, papel: "DONO", modulos: ["NUTRICAO"] })
  })
  afterAll(() => prisma.$disconnect())

  it("calcula, lê o resultado e respeita módulo e papel", async () => {
    const params = { params: Promise.resolve({ id: receitaId }) }
    expect((await POST(requisicao("POST", `/api/v1/receitas/${receitaId}/nutricao`), params)).status).toBe(200)
    expect((await GET(requisicao("GET", `/api/v1/receitas/${receitaId}/nutricao`), params)).status).toBe(200)
    sessao.papel = "COZINHA"
    expect((await POST(requisicao("POST", `/api/v1/receitas/${receitaId}/nutricao`), params)).status).toBe(403)
    sessao.modulos = []
    expect((await GET(requisicao("GET", `/api/v1/receitas/${receitaId}/nutricao`), params)).status).toBe(403)
  })
})
