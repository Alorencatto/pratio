import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { paraDataDoBanco } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { obterPainelDeHoje } from "@/lib/services/hoje"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { limparBanco } from "./ajudantes"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"

const CAMPOS_FINANCEIROS = ["custoEstimadoCentavos", "recebidoCentavos", "aReceberCentavos", "financeiro", "precoCentavos"]

/** Hoje: um pedido confirmado de 3 un (R$ 30), um pendente de 2 un (R$ 20), um cancelado (ignorado) e um confirmado atrasado de ontem. */
async function montarDia(nome: string) {
  const c = await montarCenarioDeProducao(nome)
  const confirmado = await c.pedido(0, 3, "CONFIRMADO")
  await c.pedido(0, 2, "PENDENTE")
  await c.pedido(0, 9, "CANCELADO")
  // O serviço não cria pedido no passado: cria hoje e recua a data.
  const atrasado = await c.pedido(0, 1, "CONFIRMADO")
  await prismaDoTenant(c.tenant.id).pedido.update({ where: { id: atrasado.id }, data: { dataEntrega: paraDataDoBanco(diaDaquiA(-1)) } })
  await prismaDoTenant(c.tenant.id).pagamento.create({
    data: { tenantId: c.tenant.id, pedidoId: confirmado.id, metodo: "PIX", valorCentavos: 1000, status: "CONFIRMADO" },
  })
  return { ...c, hoje: diaDaquiA(0) }
}

describe("painel Hoje RF-501", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("Dono vê produção com custo, ações, entregas e pagamentos sem contar o parcial duas vezes", async () => {
    const c = await montarDia("Hoje A")
    const painel = await obterPainelDeHoje(c.tenant.id, "DONO", c.hoje)

    expect(painel.totalDePedidos).toBe(2)
    expect(painel.porStatus).toEqual({ CONFIRMADO: 1, PENDENTE: 1 })
    expect(painel.producao?.produtos).toEqual([expect.objectContaining({ nome: "Pão", quantidade: 3 })])
    expect(painel.producao?.custoEstimadoCentavos).toBeGreaterThan(0)
    expect(painel.producao?.compras.map((compra) => compra.nome).sort()).toEqual(["Caixa", "Farinha"])

    const motivos = painel.exigemAcao.map((p) => p.motivo).sort()
    expect(motivos).toEqual(["Aguardando confirmação", "Entrega atrasada"])
    // A pendente não aparece nas entregas até ser confirmada.
    expect(painel.entregas).toHaveLength(1)

    expect(painel.financeiro).toMatchObject({
      recebidoCentavos: 1000,
      aReceberCentavos: 4000,
      pagos: 0,
      parciais: 1,
      naoPagos: 1,
    })
    expect(painel.financeiro?.criterio).toContain("parcial conta uma vez em cada lado")
  })

  it("Cozinha vê produção e compras, mas nenhum custo nem valor financeiro (D50)", async () => {
    const c = await montarDia("Hoje A")
    const painel = await obterPainelDeHoje(c.tenant.id, "COZINHA", c.hoje)

    expect(painel.producao?.produtos).toHaveLength(1)
    expect(painel.financeiro).toBeUndefined()
    const texto = JSON.stringify(painel)
    for (const campo of CAMPOS_FINANCEIROS) expect(texto, campo).not.toContain(`"${campo}"`)
    expect(painel.exigemAcao.map((p) => p.motivo)).not.toContain("Entregue sem pagamento completo")
  })

  it("Atendente vê pagamentos, mas não produção nem compras", async () => {
    const c = await montarDia("Hoje A")
    const painel = await obterPainelDeHoje(c.tenant.id, "ATENDENTE", c.hoje)

    expect(painel.producao).toBeUndefined()
    expect(painel.financeiro?.recebidoCentavos).toBe(1000)
  })

  it("Entregador vê só entregas, sem produção, ações ou valores", async () => {
    const c = await montarDia("Hoje A")
    const painel = await obterPainelDeHoje(c.tenant.id, "ENTREGADOR", c.hoje)

    // Todos os pedidos do cenário são retiradas.
    expect(painel.entregas).toEqual([])
    expect(painel.producao).toBeUndefined()
    expect(painel.financeiro).toBeUndefined()
    expect(painel.exigemAcao).toEqual([])
    expect(painel.porStatus).toEqual({})
  })

  it("isola os tenants: outro negócio não enxerga pedidos, produção nem pagamentos", async () => {
    const a = await montarDia("Hoje A")
    const b = await montarCenarioDeProducao("Hoje B")
    const painelB = await obterPainelDeHoje(b.tenant.id, "DONO", a.hoje)

    expect(painelB.totalDePedidos).toBe(0)
    expect(painelB.entregas).toEqual([])
    expect(painelB.exigemAcao).toEqual([])
    expect(painelB.producao?.produtos).toEqual([])
    expect(painelB.financeiro).toMatchObject({ recebidoCentavos: 0, aReceberCentavos: 0 })
  })
})
