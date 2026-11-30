import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { obterLogoPublico, obterMarcaPublica } from "@/lib/services/vitrine-publica"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

/** RF-005: a consulta pública de marca só alcança o tenant resolvido pelo slug. */
describe("marca pública por tenant", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("não expõe a chave interna e não mistura dados de logos entre vitrines", async () => {
    const { tenant: tenantA } = await criarTenantDeTeste("Marca A")
    const { tenant: tenantB } = await criarTenantDeTeste("Marca B")
    await prismaDoTenant(tenantA.id).tenant.update({
      where: { id: tenantA.id },
      data: { corPrimaria: "#16A34A", logoUrl: "https://midia.test/a.webp", logoChave: `logos/${tenantA.id}/11111111-1111-1111-1111-111111111111.webp` },
    })
    await prismaDoTenant(tenantB.id).tenant.update({
      where: { id: tenantB.id },
      data: { corPrimaria: "#7C3AED", logoUrl: "https://midia.test/b.webp", logoChave: `logos/${tenantB.id}/22222222-2222-2222-2222-222222222222.webp` },
    })

    const marcaA = await obterMarcaPublica(tenantA.slug)
    const marcaB = await obterMarcaPublica(tenantB.slug)
    const logoA = await obterLogoPublico(tenantA.slug)

    expect(marcaA).toMatchObject({ nome: "Marca A", logoUrl: "https://midia.test/a.webp", corPrimaria: "#16A34A" })
    expect(marcaB).toMatchObject({ nome: "Marca B", logoUrl: "https://midia.test/b.webp", corPrimaria: "#7C3AED" })
    expect(marcaA).not.toHaveProperty("logoChave")
    expect(logoA).toMatchObject({ id: tenantA.id, logoChave: `logos/${tenantA.id}/11111111-1111-1111-1111-111111111111.webp` })
    expect(logoA).not.toMatchObject({ id: tenantB.id })
  })
})
