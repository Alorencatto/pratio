import { afterAll, beforeEach, describe, expect, it } from "vitest"
import { CABECALHO_CSV } from "@/lib/domain/csv-de-insumos"
import { prisma } from "@/lib/prisma"
import { importarInsumos } from "@/lib/services/importacao-de-insumos"
import { listarHistoricoDeInsumo } from "@/lib/services/historico-de-insumo"
import { atualizarPrecosEmLote } from "@/lib/services/insumos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

describe("RF-106 e RF-107", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("importa só após confirmação e preserva isolamento de histórico e atualização por ID", async () => {
    const a = await criarTenantDeTeste("A")
    const b = await criarTenantDeTeste("B")
    const csv = `\uFEFF${CABECALHO_CSV}\r\n"Farinha; especial";INGREDIENTE;KG;1;10,00;1;1;;criar\r\n`
    const previa = await importarInsumos(a.tenant.id, a.user.id, csv)
    expect(await prismaDoTenant(a.tenant.id).insumo.count()).toBe(0)
    expect(previa).toMatchObject({ revisao: expect.any(String) })
    if (!("revisao" in previa) || !previa.revisao) throw new Error("Prévia inválida.")
    await expect(importarInsumos(b.tenant.id, b.user.id, csv, previa.revisao)).rejects.toMatchObject({ status: 409 })
    await expect(importarInsumos(a.tenant.id, a.user.id, csv, previa.revisao)).resolves.toMatchObject({ criados: 1 })
    const insumo = await prismaDoTenant(a.tenant.id).insumo.findFirstOrThrow()
    await expect(listarHistoricoDeInsumo(b.tenant.id, insumo.id)).rejects.toMatchObject({ status: 404 })
    const estrangeiro = `${CABECALHO_CSV}\nFarinha;INGREDIENTE;KG;1;11,20;1;1;${insumo.id};atualizar`
    await expect(importarInsumos(b.tenant.id, b.user.id, estrangeiro)).resolves.toMatchObject({ revisao: null })
    await expect(atualizarPrecosEmLote(a.tenant.id, a.user.id, { itens: [{ id: insumo.id, embalagemPrecoCentavos: 1120 }] }))
      .resolves.toMatchObject({ alertas: [{ nome: "Farinha; especial", percentual: 12 }] })
    expect((await listarHistoricoDeInsumo(a.tenant.id, insumo.id)).itens).toMatchObject([
      { origem: "MANUAL", variacao: { percentual: 12, alerta: true } },
      { origem: "IMPORTACAO", variacao: null },
    ])
  })

  it("bloqueia o lote inteiro se uma linha for inválida", async () => {
    const { tenant, user } = await criarTenantDeTeste()
    const csv = `${CABECALHO_CSV}\nFarinha;INGREDIENTE;KG;1;12;;;;criar\nÓleo;INGREDIENTE;L;0;8;;;;criar`
    await expect(importarInsumos(tenant.id, user.id, csv)).resolves.toMatchObject({ revisao: null })
    await expect(importarInsumos(tenant.id, user.id, csv, "confirmacao")).rejects.toMatchObject({ status: 409 })
    expect(await prismaDoTenant(tenant.id).insumo.count()).toBe(0)
  })
})
