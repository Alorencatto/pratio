import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { criarCardapio, copiarCardapio, listarCardapios } from "@/lib/services/cardapios"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("cardápios RF-301/RF-310", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("cria rascunho, copia período e mantém isolamento entre negócios", async () => {
    const { tenant, user } = await criarTenantDeTeste("Cardápio A")
    const outro = (await criarTenantDeTeste("Cardápio B")).tenant
    const id = await criarCardapio(tenant.id, user.id, { titulo: "Semana 1", tipo: "SEMANA", dataInicio: "2026-12-01", dataFim: "2026-12-07", itens: [] })
    const original = await prismaDoTenant(tenant.id).cardapio.findUniqueOrThrow({ where: { id: id.id } })
    const copiaId = await copiarCardapio(tenant.id, user.id, original.id)
    const copiado = await prismaDoTenant(tenant.id).cardapio.findUniqueOrThrow({ where: { id: copiaId.id } })
    expect(copiado).toMatchObject({ titulo: "Semana 1 (cópia)", publicado: false, dataInicio: new Date("2026-12-08T00:00:00.000Z"), dataFim: new Date("2026-12-14T00:00:00.000Z") })
    expect(await listarCardapios(outro.id)).toEqual([])
    expect(await prismaDoTenant(outro.id).cardapio.findUnique({ where: { id: original.id } })).toBeNull()
  })
})
