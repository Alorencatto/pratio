import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("referência nutricional e sobrescrita por tenant", () => {
  let tenantA: string
  let tenantB: string
  let insumoA: string
  let nutrienteId: string

  beforeAll(async () => {
    await limparBanco()
  })

  beforeEach(async () => {
    await limparBanco()
    tenantA = (await criarTenantDeTeste("A")).tenant.id
    tenantB = (await criarTenantDeTeste("B")).tenant.id

    const fonte = await prisma.fonteNutricional.create({
      data: {
        codigo: "SINTETICA",
        nome: "Fonte sintética de teste",
        versao: "2026-01",
        url: "https://example.com/fonte",
        checksum: "sha256:fixture",
        termosVerificados: true,
        termosVerificadosEm: new Date("2026-12-02T12:00:00Z"),
        atribuicao: "Fonte sintética de teste.",
      },
    })
    const nutriente = await prisma.nutriente.create({
      data: { chave: "calorias", nome: "Calorias", unidade: "KCAL", grupo: "MACROS", ordem: 1, obrigatorioRotulo: true },
    })
    nutrienteId = nutriente.id
    const referencia = await prisma.alimentoReferencia.create({
      data: {
        fonte: "SINTETICA",
        fonteNutricionalId: fonte.id,
        codigoFonte: "SINT-001",
        nome: "Alimento sintético",
        baseNutricional: "CRU",
        calorias: 100,
        proteinas: 0,
        carboidratos: 0,
        gorduras: 0,
        fibras: 0,
        nutrientes: {
          create: { nutrienteId: nutriente.id, valor: 100, estado: "CONHECIDO", unidade: "KCAL" },
        },
      },
    })

    const insumo = await prismaDoTenant(tenantA).insumo.create({
      data: {
        tenantId: tenantA,
        nome: "Insumo A",
        unidadeBase: "G",
        embalagemQtde: 1000,
        embalagemPrecoCentavos: 100,
        custoPorUnidadeBaseCentavos: 0.1,
        alimentoReferenciaId: referencia.id,
      },
    })
    insumoA = insumo.id
  })

  afterAll(() => prisma.$disconnect())

  it("permite leitura global, mas bloqueia escrita global pelo client do tenant", async () => {
    const b = prismaDoTenant(tenantB)

    expect(await b.fonteNutricional.count()).toBe(1)
    expect(await b.nutriente.findUnique({ where: { id: nutrienteId } })).not.toBeNull()
    expect(await b.alimentoReferenciaNutriente.count()).toBe(1)
    await expect(b.fonteNutricional.deleteMany()).rejects.toThrow(/não é acessível/)
    await expect(b.nutriente.create({ data: { chave: "proteinas", nome: "Proteínas", unidade: "G", ordem: 2 } })).rejects.toThrow(
      /não é acessível/,
    )
    await expect(b.alimentoReferenciaNutriente.deleteMany()).rejects.toThrow(/não é acessível/)
  })

  it("não permite que um tenant consulte ou grave a sobrescrita de outro", async () => {
    const a = prismaDoTenant(tenantA)
    const b = prismaDoTenant(tenantB)
    await a.insumoNutriente.create({
      data: { tenantId: tenantA, insumoId: insumoA, nutrienteId, valor: 90, estado: "CONHECIDO", unidade: "KCAL", origem: "OVERRIDE" },
    })

    expect(await b.insumoNutriente.findMany()).toEqual([])
    expect(await b.insumoNutriente.findUnique({ where: { tenantId_insumoId_nutrienteId: { tenantId: tenantB, insumoId: insumoA, nutrienteId } } })).toBeNull()
    await expect(
      b.insumoNutriente.create({
        data: { tenantId: tenantA, insumoId: insumoA, nutrienteId, valor: 80, estado: "CONHECIDO", unidade: "KCAL", origem: "OVERRIDE" },
      }),
    ).rejects.toThrow(/divergente/)
  })
})
