import { afterAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("resultado nutricional persistido (RF-209/RF-1001)", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("persiste porção, hash, estado incompleto e faltantes sem preencher macro nulo", async () => {
    const { tenant } = await criarTenantDeTeste("Cálculo")
    const produto = await prisma.produto.create({
      data: {
        tenantId: tenant.id,
        nome: "Marmita teste",
        precoVendaCentavos: 2500,
        pesoLiquidoG: 350,
        porcaoQuantidade: 350,
        porcaoUnidade: "G",
        medidaCaseira: "1 unidade",
        porcoesPorEmbalagem: 1,
        calorias: 400,
        proteinas: null,
      },
    })
    const nutriente = await prisma.nutriente.create({
      data: { chave: "calorias", nome: "Calorias", unidade: "KCAL", obrigatorioRotulo: true },
    })

    const calculo = await prisma.calculoNutricional.create({
      data: {
        tenantId: tenant.id,
        produtoId: produto.id,
        estado: "INCOMPLETO",
        quantidadeFinal: 350,
        unidadeFinal: "G",
        porcoes: 1,
        hashEntrada: "hash-calculo-1",
        faltantes: ["proteinas"],
        nutrientes: {
          create: {
            tenantId: tenant.id,
            nutrienteId: nutriente.id,
            valorPorPorcao: 400,
            valorPor100: 114.285714,
            estado: "CONHECIDO",
            unidade: "KCAL",
          },
        },
      },
      include: { nutrientes: true },
    })

    expect(calculo.estado).toBe("INCOMPLETO")
    expect(calculo.faltantes).toEqual(["proteinas"])
    expect(calculo.hashEntrada).toBe("hash-calculo-1")
    expect(calculo.nutrientes[0]?.valorPorPorcao?.toNumber()).toBe(400)
    expect((await prisma.produto.findUniqueOrThrow({ where: { id: produto.id } })).porcaoQuantidade?.toNumber()).toBe(350)
    expect((await prisma.produto.findUniqueOrThrow({ where: { id: produto.id } })).proteinas).toBeNull()
  })

  it("isola o cálculo e a configuração de porção entre tenants", async () => {
    const a = await criarTenantDeTeste("A")
    const b = await criarTenantDeTeste("B")
    const produto = await prisma.produto.create({ data: { tenantId: a.tenant.id, nome: "Produto A", precoVendaCentavos: 1000 } })
    const calculo = await prisma.calculoNutricional.create({
      data: { tenantId: a.tenant.id, produtoId: produto.id, estado: "COMPLETO", hashEntrada: "hash-a", faltantes: [] },
    })

    expect(await prismaDoTenant(b.tenant.id).calculoNutricional.findMany()).toEqual([])
    expect(await prismaDoTenant(b.tenant.id).calculoNutricional.findUnique({ where: { id: calculo.id } })).toBeNull()
    await expect(
      prismaDoTenant(b.tenant.id).calculoNutricional.create({
        data: { tenantId: a.tenant.id, produtoId: produto.id, estado: "COMPLETO", hashEntrada: "forjado", faltantes: [] },
      }),
    ).rejects.toThrow(/divergente/)
  })
})
