import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as margens } from "@/app/api/v1/financeiro/margens/route"
import { GET as resumo } from "@/app/api/v1/financeiro/resumo/route"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"
import { limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", papel: "DONO", modulos: ["FINANCEIRO"] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

const params = { params: Promise.resolve({}) }
const requisicao = (rota: string, de = diaDaquiA(1), ate = de) =>
  new Request(`http://localhost/api/v1/financeiro/${rota}?de=${de}&ate=${ate}`)

describe("RF-901/902 financeiro", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("filtra o período e isola os dados, preservando o custo do pedido e excluindo estornos", async () => {
    const c = await montarCenarioDeProducao("Financeiro A")
    const outro = await montarCenarioDeProducao("Financeiro B")
    const pedido = await c.pedido(1, 2, "CONFIRMADO")
    await c.pedido(1, 3, "CANCELADO")
    await c.pedido(1, 3, "PENDENTE")
    await c.pedido(2, 3, "CONFIRMADO")
    await outro.pedido(1, 5, "CONFIRMADO")
    const db = prismaDoTenant(c.tenant.id)
    const pedidoOriginal = await db.pedido.findUniqueOrThrow({ where: { id: pedido.id } })
    await db.produto.update({ where: { id: c.produtoId }, data: { custoTotalCentavos: 99999 } })
    await db.pagamento.createMany({ data: [
      { tenantId: c.tenant.id, pedidoId: pedido.id, metodo: "PIX", status: "CONFIRMADO", valorCentavos: 500 },
      { tenantId: c.tenant.id, pedidoId: pedido.id, metodo: "PIX", status: "ESTORNADO", valorCentavos: 400 },
    ] })
    Object.assign(sessao, { tenantId: c.tenant.id, papel: "DONO", modulos: ["FINANCEIRO"] })
    expect(await (await resumo(requisicao("resumo"), params)).json()).toMatchObject({
      quantidadePedidos: 1, faturamentoCentavos: 2000, ticketMedioCentavos: 2000, recebidoCentavos: 500, aReceberCentavos: 1500,
    })
    const dados = await (await margens(requisicao("margens"), params)).json()
    expect(dados.porPedido).toEqual([expect.objectContaining({
      id: pedido.id, custoCentavos: pedidoOriginal.custoTotalCentavos, margemCentavos: 2000 - pedidoOriginal.custoTotalCentavos,
    })])
    expect(dados.porProduto).toEqual([expect.objectContaining({ id: c.produtoId, quantidade: 2, custoCentavos: pedidoOriginal.custoTotalCentavos })])

    sessao.tenantId = outro.tenant.id
    expect(await (await resumo(requisicao("resumo"), params)).json()).toMatchObject({ quantidadePedidos: 1, faturamentoCentavos: 5000 })
    expect((await (await margens(requisicao("margens"), params)).json()).porProduto)
      .toEqual([expect.objectContaining({ id: outro.produtoId })])
    sessao.papel = "GERENTE"
    expect((await margens(requisicao("margens"), params)).status).toBe(200)
    expect((await resumo(requisicao("resumo", diaDaquiA(2), diaDaquiA(1)), params)).status).toBe(422)
    for (const papel of ["COZINHA", "ATENDENTE", "ENTREGADOR"]) {
      sessao.papel = papel
      expect((await resumo(requisicao("resumo"), params)).status).toBe(403)
      expect((await margens(requisicao("margens"), params)).status).toBe(403)
    }
    Object.assign(sessao, { papel: "DONO", modulos: [] })
    expect((await resumo(requisicao("resumo"), params)).status).toBe(403)
    expect((await margens(requisicao("margens"), params)).status).toBe(403)
  })
})
