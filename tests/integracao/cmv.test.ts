import { TZDate } from "@date-fns/tz"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as cmv } from "@/app/api/v1/financeiro/cmv/route"
import { GET as fechamento } from "@/app/api/v1/financeiro/fechamento/route"
import type { ISODateString } from "@/lib/domain/datas"
import { prisma } from "@/lib/prisma"
import { calcularCmv } from "@/lib/services/cmv"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"
import { limparBanco } from "./ajudantes"

const sessao = vi.hoisted(() => ({ tenantId: "", papel: "DONO", modulos: ["FINANCEIRO", "ESTOQUE"] as string[] }))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

const params = { params: Promise.resolve({}) }
const requisicao = (rota: "cmv" | "fechamento", de: string, ate: string) =>
  new Request(`http://localhost/api/v1/financeiro/${rota}?de=${de}&ate=${ate}`)

describe("RF-908 CMV real × teórico", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("isola por tenant e bloqueia papéis/módulo sem permissão", async () => {
    const a = await montarCenarioDeProducao("Cmv A")
    const b = await montarCenarioDeProducao("Cmv B")
    const entrega = diaDaquiA(1)
    await a.pedido(1, 2, "CONFIRMADO")
    await b.pedido(1, 5, "CONFIRMADO")

    Object.assign(sessao, { tenantId: a.tenant.id, papel: "DONO", modulos: ["FINANCEIRO", "ESTOQUE"] })
    const dadosA = await (await cmv(requisicao("cmv", entrega, entrega), params)).json()
    expect(dadosA.teorico.centavos).toBeGreaterThan(0)

    Object.assign(sessao, { tenantId: b.tenant.id })
    const dadosB = await (await cmv(requisicao("cmv", entrega, entrega), params)).json()
    expect(dadosB.teorico.centavos).not.toBe(dadosA.teorico.centavos)

    const soA = await calcularCmv(a.tenant.id, { de: entrega, ate: entrega })
    expect(soA.teorico.centavos).toBe(dadosA.teorico.centavos)

    for (const papel of ["COZINHA", "ATENDENTE", "ENTREGADOR"]) {
      sessao.papel = papel
      expect((await cmv(requisicao("cmv", entrega, entrega), params)).status).toBe(403)
    }
    Object.assign(sessao, { papel: "DONO", modulos: [] })
    expect((await cmv(requisicao("cmv", entrega, entrega), params)).status).toBe(403)
    Object.assign(sessao, { modulos: ["ESTOQUE"] })
    expect((await cmv(requisicao("cmv", entrega, entrega), params)).status).toBe(403)
  })

  it("sem ESTOQUE devolve teórico e real null com motivo", async () => {
    const c = await montarCenarioDeProducao("Cmv Sem Estoque")
    // Sem linha TenantModulo ESTOQUE ativo.
    const entrega = diaDaquiA(1)
    await c.pedido(1, 1, "CONFIRMADO")
    Object.assign(sessao, { tenantId: c.tenant.id, papel: "DONO", modulos: ["FINANCEIRO"] })
    const dados = await (await cmv(requisicao("cmv", entrega, entrega), params)).json()
    expect(dados.real).toBeNull()
    expect(dados.desvioCentavos).toBeNull()
    expect(dados.motivoRealIndisponivel).toMatch(/Estoque/)
  })

  it("10×150 g teórico vs 1.800 g real a R$ 0,03/g → +R$ 9,00; multi-lote; 22:30 Brasília; perdas", async () => {
    const c = await montarCenarioDeProducao("Cmv Real")
    const entrega = diaDaquiA(1) as ISODateString
    const db = prismaDoTenant(c.tenant.id)
    await prisma.tenantModulo.create({
      data: { tenantId: c.tenant.id, modulo: "ESTOQUE", ativo: true },
    })

    // Produto só com 150 g de farinha (seed controlada da issue).
    await db.produtoItem.deleteMany({ where: { produtoId: c.produtoId } })
    await db.produtoItem.create({
      data: {
        tenantId: c.tenant.id,
        produtoId: c.produtoId,
        insumoId: c.farinhaId,
        receitaId: null,
        quantidade: 150,
        unidade: "G",
        ordem: 0,
      },
    })
    await db.insumo.update({
      where: { id: c.farinhaId },
      data: { custoPorUnidadeBaseCentavos: 3 },
    })

    const pedido = await c.pedido(1, 10, "CONFIRMADO")
    await db.pedido.update({
      where: { id: pedido.id },
      data: { custoDiretoCentavos: 4500, custoIndiretoCentavos: 0, custoTotalCentavos: 4500 },
    })
    await db.pedidoItem.updateMany({
      where: { pedidoId: pedido.id },
      data: { custoDiretoUnitarioCentavos: 450, custoUnitarioCentavos: 450 },
    })

    const [ano, mes, dia] = entrega.split("-").map(Number) as [number, number, number]
    const criadoEm = new Date(new TZDate(ano, mes - 1, dia, 22, 30, 0, "America/Sao_Paulo").getTime())

    await db.movimentacaoEstoque.createMany({
      data: [
        {
          tenantId: c.tenant.id,
          tipoItem: "INSUMO",
          insumoId: c.farinhaId,
          tipo: "PRODUCAO",
          quantidade: 800,
          saldoAnterior: 2000,
          saldoAtual: 1200,
          createdAt: criadoEm,
        },
        {
          tenantId: c.tenant.id,
          tipoItem: "INSUMO",
          insumoId: c.farinhaId,
          tipo: "PRODUCAO",
          quantidade: 700,
          saldoAnterior: 1200,
          saldoAtual: 500,
          createdAt: criadoEm,
        },
        {
          tenantId: c.tenant.id,
          tipoItem: "INSUMO",
          insumoId: c.farinhaId,
          tipo: "PERDA",
          quantidade: 300,
          saldoAnterior: 500,
          saldoAtual: 200,
          motivo: "Vencido no lote",
          motivoPadrao: "VENCIDO",
          createdAt: criadoEm,
        },
      ],
    })

    Object.assign(sessao, { tenantId: c.tenant.id, papel: "DONO", modulos: ["FINANCEIRO", "ESTOQUE"] })
    const dados = await (await cmv(requisicao("cmv", entrega, entrega), params)).json()
    const fecha = await (await fechamento(requisicao("fechamento", entrega, entrega), params)).json()

    expect(dados.teorico.centavos).toBe(fecha.custoDiretoCentavos)
    expect(dados.teorico.centavos).toBe(4500)
    expect(dados.real).not.toBeNull()
    expect(dados.real.centavos).toBe(5400)
    expect(dados.desvioCentavos).toBe(900)
    expect(dados.causas.perdasCentavos).toBe(900)
    expect(dados.perdas.totalCentavos).toBe(dados.causas.perdasCentavos)
    expect(dados.perdas.totalCentavos).toBe(900)
    expect(dados.perdas.porMotivo).toEqual([{ motivo: "VENCIDO", rotulo: "Vencido", centavos: 900 }])
    expect(dados.perdas.porItem).toEqual([
      { insumoId: c.farinhaId, nome: "Farinha", quantidade: 300, centavos: 900 },
    ])

    const linha = dados.porInsumo.find((l: { insumoId: string }) => l.insumoId === c.farinhaId)
    expect(linha.quantidadeTeorica).toBe(1500)
    expect(linha.quantidadeReal).toBe(1800)
    expect(linha.diferencaQuantidade).toBe(300)
    expect(linha.diferencaCentavos).toBe(900)
  })

  it("com ESTOQUE e sem saídas: real null", async () => {
    const c = await montarCenarioDeProducao("Cmv Sem Mov")
    await prisma.tenantModulo.create({
      data: { tenantId: c.tenant.id, modulo: "ESTOQUE", ativo: true },
    })
    const entrega = diaDaquiA(1)
    await c.pedido(1, 1, "CONFIRMADO")
    Object.assign(sessao, { tenantId: c.tenant.id, papel: "DONO", modulos: ["FINANCEIRO", "ESTOQUE"] })
    const dados = await (await cmv(requisicao("cmv", entrega, entrega), params)).json()
    expect(dados.real).toBeNull()
    expect(dados.desvioCentavos).toBeNull()
    expect(dados.motivoRealIndisponivel).toMatch(/Sem movimentação/)
  })

  it("sem pedidos: teórico 0 com aviso e percentuais nulos", async () => {
    const c = await montarCenarioDeProducao("Cmv Vazio")
    await prisma.tenantModulo.create({
      data: { tenantId: c.tenant.id, modulo: "ESTOQUE", ativo: true },
    })
    const entrega = diaDaquiA(1)
    Object.assign(sessao, { tenantId: c.tenant.id, papel: "DONO", modulos: ["FINANCEIRO", "ESTOQUE"] })
    const dados = await (await cmv(requisicao("cmv", entrega, entrega), params)).json()
    expect(dados.teorico.centavos).toBe(0)
    expect(dados.teorico.percentualReceita).toBeNull()
    expect(dados.avisos.some((a: string) => a.includes("Nenhum pedido"))).toBe(true)
  })

  it("rejeita período inválido com 422", async () => {
    const c = await montarCenarioDeProducao("Cmv Periodo")
    Object.assign(sessao, { tenantId: c.tenant.id, papel: "DONO", modulos: ["FINANCEIRO"] })
    expect((await cmv(requisicao("cmv", diaDaquiA(2), diaDaquiA(1)), params)).status).toBe(422)
  })
})
