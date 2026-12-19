import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { proximoNumero } from "@/lib/services/contador-sequencial"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"

/**
 * Teste de vazamento entre tenants (seção 8.3). É a garantia real do isolamento; a extension é a
 * primeira linha de defesa. Bloqueia o merge se falhar (job de CI "isolamento").
 */
describe("isolamento entre tenants (Prisma extension)", () => {
  let tenantA: string
  let tenantB: string
  let categoriaA: string
  let clienteA: string
  let cardapioA: string

  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())

  beforeEach(async () => {
    await limparBanco()
    tenantA = (await criarTenantDeTeste("A")).tenant.id
    tenantB = (await criarTenantDeTeste("B")).tenant.id
    const a = prismaDoTenant(tenantA)
    categoriaA = (await a.categoria.create({ data: { tenantId: tenantA, tipo: "INSUMO", nome: "Laticínios" } })).id
    clienteA = (await a.cliente.create({ data: { tenantId: tenantA, nome: "Maria", telefone: "+5511999990001" } })).id
    cardapioA = (await a.cardapio.create({ data: { tenantId: tenantA, titulo: "Menu A", tipo: "DIA", dataInicio: new Date("2026-12-01T00:00:00Z"), dataFim: new Date("2026-12-01T00:00:00Z") } })).id
    await prismaDoTenant(tenantB).cliente.create({ data: { tenantId: tenantB, nome: "João", telefone: "+5511999990002" } })
  })

  it("leituras de um tenant nunca retornam linhas do outro", async () => {
    const b = prismaDoTenant(tenantB)
    expect(await b.categoria.findMany()).toEqual([])
    expect(await b.categoria.findFirst()).toBeNull()
    expect(await b.categoria.findUnique({ where: { id: categoriaA } })).toBeNull()
    expect(await b.categoria.count()).toBe(0)
    expect(await b.cliente.count()).toBe(1)
    expect((await b.cliente.findMany()).map((c) => c.nome)).toEqual(["João"])
    expect(await b.cliente.findUnique({ where: { id: clienteA } })).toBeNull()
    await expect(b.cliente.findUniqueOrThrow({ where: { id: clienteA } })).rejects.toThrow()
    const agregado = await b.cliente.aggregate({ _count: true })
    expect(agregado._count).toBe(1)
    const agrupado = await b.cliente.groupBy({ by: ["nome"], _count: true })
    expect(agrupado.map((g) => g.nome)).toEqual(["João"])
    expect(await b.cardapio.findUnique({ where: { id: cardapioA } })).toBeNull()
    expect(await b.cardapio.findMany()).toEqual([])
  })

  it("tenantId informado pelo chamador e divergente da sessão falha alto, nunca vaza", async () => {
    const b = prismaDoTenant(tenantB)
    await expect(b.cliente.findMany({ where: { tenantId: tenantA } })).rejects.toThrow(/divergente/)
    await expect(b.cliente.findUnique({ where: { id: clienteA, tenantId: tenantA } })).rejects.toThrow(/divergente/)
    await expect(b.cliente.updateMany({ where: { tenantId: tenantA }, data: { nome: "X" } })).rejects.toThrow(/divergente/)
    await expect(b.cliente.deleteMany({ where: { tenantId: tenantA } })).rejects.toThrow(/divergente/)
    await expect(
      b.categoria.create({ data: { tenantId: tenantA, tipo: "PRODUTO", nome: "Forjada" } }),
    ).rejects.toThrow(/divergente/)
    await expect(
      b.categoria.createMany({ data: [{ tenantId: tenantA, tipo: "PRODUTO", nome: "Forjada" }] }),
    ).rejects.toThrow(/divergente/)
    expect(await prisma.categoria.count({ where: { tenantId: tenantB } })).toBe(0)
  })

  it("condições OR/NOT do chamador não escapam do filtro de tenant", async () => {
    const b = prismaDoTenant(tenantB)
    expect(await b.cliente.findMany({ where: { OR: [{ nome: "Maria" }, { nome: "João" }] } })).toHaveLength(1)
    expect(await b.cliente.findMany({ where: { NOT: { nome: "João" } } })).toHaveLength(0)
    expect(await b.cliente.findMany({ where: { tenantId: { in: [tenantA, tenantB] } } })).toHaveLength(1)
  })

  it("alterações e remoções de um tenant não atingem o outro", async () => {
    const b = prismaDoTenant(tenantB)
    await expect(b.cliente.update({ where: { id: clienteA }, data: { nome: "Invasor" } })).rejects.toThrow()
    expect((await b.cliente.updateMany({ where: { id: clienteA }, data: { nome: "Invasor" } })).count).toBe(0)
    await expect(b.cliente.delete({ where: { id: clienteA } })).rejects.toThrow()
    expect((await b.cliente.deleteMany({ where: { id: clienteA } })).count).toBe(0)
    expect((await b.cliente.deleteMany()).count).toBe(1) // só o do próprio tenant
    const intacto = await prisma.cliente.findUnique({ where: { id: clienteA } })
    expect(intacto?.nome).toBe("Maria")
    expect(intacto?.tenantId).toBe(tenantA)
  })

  it("create, createMany e upsert gravam sempre no tenant da sessão", async () => {
    const b = prismaDoTenant(tenantB)
    const criado = await b.categoria.create({ data: { tenantId: tenantB, tipo: "PRODUTO", nome: "Uma" } })
    expect(criado.tenantId).toBe(tenantB)

    await b.categoria.createMany({
      data: [
        { tenantId: tenantB, tipo: "PRODUTO", nome: "Lote 1" },
        { tenantId: tenantB, tipo: "PRODUTO", nome: "Lote 2" },
      ],
    })
    const retornadas = await b.categoria.createManyAndReturn({
      data: [{ tenantId: tenantB, tipo: "PRODUTO", nome: "Lote 3" }],
    })
    expect(retornadas.every((c) => c.tenantId === tenantB)).toBe(true)

    const upsert = await b.categoria.upsert({
      where: { id: "nao-existe" },
      create: { tenantId: tenantB, tipo: "PRODUTO", nome: "Upsert" },
      update: {},
    })
    expect(upsert.tenantId).toBe(tenantB)

    expect(await prisma.categoria.count({ where: { tenantId: tenantA } })).toBe(1) // só a original
    expect(await prisma.categoria.count({ where: { tenantId: tenantB } })).toBe(5)
  })

  it("o Tenant só enxerga e altera a si mesmo; não cria nem remove", async () => {
    const b = prismaDoTenant(tenantB)
    expect((await b.tenant.findMany()).map((t) => t.id)).toEqual([tenantB])
    await expect(b.tenant.findUnique({ where: { id: tenantA } })).rejects.toThrow(/divergente/)
    await expect(b.tenant.update({ where: { id: tenantA }, data: { nome: "Invasor" } })).rejects.toThrow(/divergente/)
    await expect(b.tenant.delete({ where: { id: tenantB } })).rejects.toThrow(/não é permitida/)
    await expect(b.tenant.create({ data: { nome: "X", slug: "x-x-x" } })).rejects.toThrow(/não é permitida/)
  })

  it("User, Sessao e EventoWebhook não são acessíveis pelo client do tenant", async () => {
    const b = prismaDoTenant(tenantB)
    await expect(b.user.findMany()).rejects.toThrow(/não é acessível/)
    await expect(b.sessao.findMany()).rejects.toThrow(/não é acessível/)
    await expect(b.eventoWebhook.findMany()).rejects.toThrow(/não é acessível/)
  })

  it("dados de referência globais: leitura sim, escrita não", async () => {
    await prisma.planoSaas.create({ data: { codigo: "gratis", nome: "Grátis", precoMensalCentavos: 0 } })
    const b = prismaDoTenant(tenantB)
    expect(await b.planoSaas.count()).toBe(1)
    await expect(b.planoSaas.deleteMany()).rejects.toThrow(/não é acessível/)
  })

  it("exige tenantId", () => {
    expect(() => prismaDoTenant("")).toThrow(/exige um tenantId/)
  })

  it("auditoria e contador sequencial respeitam o tenant", async () => {
    await registrarAuditoria({ tenantId: tenantA, entidade: "Pedido", entidadeId: "p1", acao: "DESCONTO", depois: { valor: 10 } })
    expect(await prismaDoTenant(tenantB).auditLog.count()).toBe(0)
    expect(await prismaDoTenant(tenantA).auditLog.count()).toBe(1)

    expect(await proximoNumero(tenantA, "pedido")).toBe(1)
    expect(await proximoNumero(tenantA, "pedido")).toBe(2)
    expect(await proximoNumero(tenantB, "pedido")).toBe(1) // sequência independente por tenant
    expect(await proximoNumero(tenantA, "outra")).toBe(1)
  })

  it("o contador sequencial não repete números sob concorrência", async () => {
    const numeros = await Promise.all(Array.from({ length: 25 }, () => proximoNumero(tenantA, "pedido")))
    expect(new Set(numeros).size).toBe(25)
    expect(Math.max(...numeros)).toBe(25)
  })

  it("rendimento registrado não atravessa tenant (#204)", async () => {
    const receitaA = await prismaDoTenant(tenantA).receita.create({
      data: { tenantId: tenantA, nome: "Massa A", rendimentoQtde: 10, rendimentoUnidade: "UN" },
    })
    const donoA = await prisma.membership.findFirstOrThrow({ where: { tenantId: tenantA } })
    const registro = await prismaDoTenant(tenantA).rendimentoRegistrado.create({
      data: {
        tenantId: tenantA,
        receitaId: receitaA.id,
        data: new Date("2026-12-19T00:00:00Z"),
        qtdeEsperada: 10,
        qtdeReal: 9,
        userId: donoA.userId,
      },
    })
    expect(await prismaDoTenant(tenantB).rendimentoRegistrado.findMany()).toHaveLength(0)
    const alterado = await prismaDoTenant(tenantB).rendimentoRegistrado.updateMany({
      where: { id: registro.id },
      data: { qtdeReal: 1 },
    })
    expect(alterado.count).toBe(0)
  })

  it("dispensa de alerta de inflação não atravessa tenant (#123)", async () => {
    const alertaA = await prismaDoTenant(tenantA).alertaInflacaoInsumo.create({
      data: { tenantId: tenantA, dados: { insumos: [], produtos: [] } },
    })
    const resultado = await prismaDoTenant(tenantB).alertaInflacaoInsumo.updateMany({
      where: { id: alertaA.id, dispensadoEm: null },
      data: { dispensadoEm: new Date() },
    })
    expect(resultado.count).toBe(0)
    expect((await prisma.alertaInflacaoInsumo.findUniqueOrThrow({ where: { id: alertaA.id } })).dispensadoEm).toBeNull()
  })
})
