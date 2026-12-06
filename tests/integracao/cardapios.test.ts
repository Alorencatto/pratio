import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { criarCardapio, copiarCardapio, listarCardapios, listarProdutosParaCardapio } from "@/lib/services/cardapios"
import { criarCliente } from "@/lib/services/clientes"
import { esquemaFiltrosCardapios } from "@/lib/schemas/cardapio"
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
    expect(await listarCardapios(outro.id)).toEqual({ itens: [], proximoCursor: null })
    expect(await prismaDoTenant(outro.id).cardapio.findUnique({ where: { id: original.id } })).toBeNull()
  })

  it("pagina e filtra cardápios sem atravessar o tenant", async () => {
    const { tenant, user } = await criarTenantDeTeste("Cardápios paginados")
    const outro = (await criarTenantDeTeste("Outro cardápio")).tenant
    const dados = (titulo: string) => ({ titulo, tipo: "SEMANA" as const, dataInicio: "2026-12-01", dataFim: "2026-12-07", itens: [] })
    const ids = [] as string[]
    for (const titulo of ["Menu A", "Menu B", "Especial"])
      ids.push((await criarCardapio(tenant.id, user.id, dados(titulo))).id)
    await prismaDoTenant(tenant.id).cardapio.update({ where: { id: ids[2] }, data: { publicado: true } })
    const primeira = await listarCardapios(tenant.id, esquemaFiltrosCardapios.parse({ limite: 2 }))
    expect(primeira.itens).toHaveLength(2)
    expect(primeira.proximoCursor).toBeTruthy()
    const segunda = await listarCardapios(tenant.id, esquemaFiltrosCardapios.parse({ limite: 2, cursor: primeira.proximoCursor }))
    expect(segunda.itens).toHaveLength(1)
    expect(new Set([...primeira.itens, ...segunda.itens].map((item) => item.id)).size).toBe(3)
    expect((await listarCardapios(tenant.id, esquemaFiltrosCardapios.parse({ publicado: "true" }))).itens.map((item) => item.titulo)).toEqual(["Especial"])
    expect(await listarCardapios(outro.id)).toEqual({ itens: [], proximoCursor: null })
  })

  it("RF-203 (#167): produto personalizado não entra no cardápio", async () => {
    const { tenant, user } = await criarTenantDeTeste("Cardápio personalizado")
    const cliente = await criarCliente(tenant.id, { nome: "Maria", telefone: "+5511999990301" })
    const personalizado = await prismaDoTenant(tenant.id).produto.create({ data: { tenantId: tenant.id, nome: "Bolo da Maria", clienteId: cliente.id, precoVendaCentavos: 4000, ativo: true } })
    const generico = await prismaDoTenant(tenant.id).produto.create({ data: { tenantId: tenant.id, nome: "Bolo genérico", precoVendaCentavos: 3000, ativo: true } })

    const opcoes = await listarProdutosParaCardapio(tenant.id)
    expect(opcoes.map((produto) => produto.id)).toEqual([generico.id])
    await expect(criarCardapio(tenant.id, user.id, { titulo: "Semana personalizada", tipo: "SEMANA", dataInicio: "2026-12-01", dataFim: "2026-12-07", itens: [{ produtoId: personalizado.id, precoCentavos: null, limiteQuantidade: null, data: null }] })).rejects.toMatchObject({ code: "PRODUTO_PERSONALIZADO", status: 422 })
  })
})
