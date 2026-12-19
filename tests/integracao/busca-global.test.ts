import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { paraDataDoBanco } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { buscarNoPainel } from "@/lib/services/busca-global"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("busca global entre tenants (RF-512, ADR 0005)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())

  beforeEach(async () => {
    await limparBanco()
  })

  it("não devolve pedido, cliente nem produto de outro tenant", async () => {
    const a = await criarTenantDeTeste("Busca A")
    const b = await criarTenantDeTeste("Busca B")
    const clienteA = await prismaDoTenant(a.tenant.id).cliente.create({
      data: { tenantId: a.tenant.id, nome: "Maria Silva", telefone: "+5511999990001" },
    })
    await prismaDoTenant(a.tenant.id).produto.create({
      data: { tenantId: a.tenant.id, nome: "Bolo de milho", precoVendaCentavos: 2500 },
    })
    await prismaDoTenant(a.tenant.id).pedido.create({
      data: {
        tenantId: a.tenant.id,
        clienteId: clienteA.id,
        numero: 12,
        dataEntrega: paraDataDoBanco("2026-12-12"),
        subtotalCentavos: 2500,
        totalCentavos: 2500,
        publicToken: `tok-busca-${a.tenant.id}-12`,
      },
    })

    const noB = await buscarNoPainel(b.tenant.id, "DONO", "Maria")
    expect(noB).toEqual({ pedidos: [], clientes: [], produtos: [] })

    const noA = await buscarNoPainel(a.tenant.id, "DONO", "Maria")
    expect(noA.clientes.map((c) => c.nome)).toEqual(["Maria Silva"])
    expect(noA.pedidos.map((p) => p.numero)).toEqual([12])

    const produtoB = await buscarNoPainel(b.tenant.id, "DONO", "Bolo")
    expect(produtoB.produtos).toEqual([])
    const produtoA = await buscarNoPainel(a.tenant.id, "COZINHA", "Bolo")
    expect(produtoA.produtos.map((p) => p.nome)).toEqual(["Bolo de milho"])
    expect(produtoA.clientes).toEqual([])
    expect(produtoA.pedidos[0]?.clienteTelefone ?? null).toBeNull()
  })
})
