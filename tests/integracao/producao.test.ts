import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { montarFolhaDeProducao } from "@/lib/domain/producao-impressao"
import { prisma } from "@/lib/prisma"
import { esquemaPeriodoDeProducao } from "@/lib/schemas/producao"
import { obterNecessidadesDoPeriodo, obterProducaoCompleta, obterProducaoDoPeriodo } from "@/lib/services/producao"

import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"

const periodo = (de: number, ate: number, incluirPendentes = false) =>
  esquemaPeriodoDeProducao.parse({ de: diaDaquiA(de), ate: diaDaquiA(ate), incluirPendentes })

const CAMPOS_FINANCEIROS = ["custoEstimadoCentavos", "precoCentavos", "custoTotalCentavos", "margem"]

function semCamposFinanceiros(resposta: unknown) {
  const texto = JSON.stringify(resposta)
  for (const campo of CAMPOS_FINANCEIROS) expect(texto, campo).not.toContain(`"${campo}"`)
}

describe("produção planejada RF-502/RF-503", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("soma só os status de produção do período e nunca conta cancelados, pendentes (por padrão) ou fora do período", async () => {
    const c = await montarCenarioDeProducao("Produção A")
    await c.pedido(1, 3, "CONFIRMADO")
    await c.pedido(2, 2, "EM_PRODUCAO")
    await c.pedido(2, 1, "PRONTO")
    await c.pedido(1, 5, "CANCELADO")
    await c.pedido(3, 4, "PENDENTE")
    await c.pedido(10, 7, "CONFIRMADO")
    await c.pedido(1, 9, "ENTREGUE")

    const padrao = await obterProducaoDoPeriodo(c.tenant.id, "DONO", periodo(1, 3))
    expect(padrao.criterios).toMatchObject({ de: diaDaquiA(1), ate: diaDaquiA(3), incluirPendentes: false, fusoHorario: "America/Sao_Paulo" })
    expect(padrao.criterios.statusConsiderados).toEqual(["CONFIRMADO", "EM_PRODUCAO", "PRONTO"])
    expect(padrao.criterios.observacao).toContain("não é quantidade produzida")
    expect(padrao.resumo).toMatchObject({ pedidos: 3, unidades: 6 })
    expect(padrao.produtos).toHaveLength(1)
    expect(padrao.produtos[0]).toMatchObject({
      nome: "Pão",
      quantidade: 6,
      porData: [
        { data: diaDaquiA(1), quantidade: 3 },
        { data: diaDaquiA(2), quantidade: 3 },
      ],
    })

    const comPendentes = await obterProducaoDoPeriodo(c.tenant.id, "DONO", periodo(1, 3, true))
    expect(comPendentes.criterios.statusConsiderados).toContain("PENDENTE")
    expect(comPendentes.produtos[0]?.quantidade).toBe(10)
  })

  it("explode insumos conforme a ADR 0014 e arredonda para embalagens inteiras", async () => {
    const c = await montarCenarioDeProducao("Produção A")
    await c.pedido(1, 3, "CONFIRMADO")
    await c.pedido(2, 2, "CONFIRMADO")

    const resposta = await obterNecessidadesDoPeriodo(c.tenant.id, "DONO", periodo(1, 2))
    // 5 pães × (200 g diretos + 100 g líquidos × FC 1,2) = 1.600 g de farinha; 5 caixas.
    expect(resposta.necessidades).toHaveLength(2)
    const farinha = resposta.necessidades.find((n) => n.insumoId === c.farinhaId)
    const caixa = resposta.necessidades.find((n) => n.insumoId === c.caixaId)
    expect(farinha).toMatchObject({ nome: "Farinha", unidade: "G", quantidadeNecessaria: 1600, embalagens: 2, quantidadeComprada: 2000, custoEstimadoCentavos: 1000 })
    expect(farinha?.embalagem).toEqual({ quantidade: 1000, precoCentavos: 500 })
    expect(caixa).toMatchObject({ tipo: "EMBALAGEM", unidade: "UN", quantidadeNecessaria: 5, embalagens: 1, quantidadeComprada: 10, custoEstimadoCentavos: 1500 })
    expect(resposta).toMatchObject({ custoEstimadoCentavos: 2500 })
  })

  it("Cozinha recebe produção e necessidades sem nenhum campo financeiro", async () => {
    const c = await montarCenarioDeProducao("Produção A")
    await c.pedido(1, 3, "CONFIRMADO")

    const producao = await obterProducaoDoPeriodo(c.tenant.id, "COZINHA", periodo(1, 1))
    const necessidades = await obterNecessidadesDoPeriodo(c.tenant.id, "COZINHA", periodo(1, 1))
    expect(producao.produtos[0]?.quantidade).toBe(3)
    expect(necessidades.necessidades.find((n) => n.insumoId === c.farinhaId)).toMatchObject({ quantidadeNecessaria: 960, embalagens: 1 })
    semCamposFinanceiros(producao)
    semCamposFinanceiros(necessidades)

    const dono = await obterProducaoDoPeriodo(c.tenant.id, "DONO", periodo(1, 1))
    expect(dono.produtos[0]).toHaveProperty("custoEstimadoCentavos")
    const gerente = await obterNecessidadesDoPeriodo(c.tenant.id, "GERENTE", periodo(1, 1))
    expect(gerente).toHaveProperty("custoEstimadoCentavos")
  })

  it("Cozinha recebe quadro, ficha e folha com preparo, mas sem nenhum campo de custo (#194)", async () => {
    const c = await montarCenarioDeProducao("Produção A")
    await c.pedido(1, 3, "CONFIRMADO")

    const cozinha = await obterProducaoCompleta(c.tenant.id, "COZINHA", periodo(1, 1))
    const ficha = cozinha.fichasTecnicas[c.produtoId]
    const preparo = { receitaId: c.receitaId, nome: "Massa", modoPreparo: "Misture até hidratar.", tempoPreparoMin: 15 }
    expect(ficha?.insumos.length).toBeGreaterThan(0)
    expect(ficha?.preparos).toEqual([preparo])
    expect(cozinha.quadro[0]?.cartoes[0]?.custoEstimadoCentavos).toBeUndefined()
    semCamposFinanceiros(cozinha)

    const folha = montarFolhaDeProducao(cozinha.quadro, cozinha.fichasTecnicas, { incluirPreparo: true })
    expect(folha.dias[0]?.produtos[0]).toMatchObject({
      produtoId: c.produtoId,
      insumos: expect.arrayContaining([{ nome: "Farinha", unidade: "G", quantidade: 960 }]),
      preparos: [{ nome: "Massa", modoPreparo: "Misture até hidratar.", tempoPreparoMin: 15 }],
    })
    semCamposFinanceiros(folha)

    const dono = await obterProducaoCompleta(c.tenant.id, "DONO", periodo(1, 1))
    expect(dono.producao.resumo).toHaveProperty("custoEstimadoCentavos")
    expect(dono.necessidades).toHaveProperty("custoEstimadoCentavos")
    expect(dono.quadro[0]?.cartoes[0]).toHaveProperty("custoEstimadoCentavos")
    expect(dono.fichasTecnicas[c.produtoId]).toEqual(ficha)
  })

  it("consolida o preparo por receita no dia e na semana, e a Cozinha não recebe custo (#198)", async () => {
    const c = await montarCenarioDeProducao("Produção A")
    await c.pedido(1, 3, "CONFIRMADO")
    await c.pedido(2, 2, "CONFIRMADO")

    const dia = await obterProducaoCompleta(c.tenant.id, "COZINHA", periodo(1, 1))
    expect(dia.preparos).toEqual([
      expect.objectContaining({
        receitaId: c.receitaId,
        nome: "Massa",
        quantidadeNecessaria: "3",
        rendimento: "1",
        fornadas: 3,
        sobra: "0",
      }),
    ])
    semCamposFinanceiros(dia)
    semCamposFinanceiros(dia.preparos)

    const semana = await obterProducaoCompleta(c.tenant.id, "COZINHA", periodo(1, 7))
    expect(semana.preparos[0]).toMatchObject({ quantidadeNecessaria: "5", fornadas: 5, sobra: "0" })
    semCamposFinanceiros(semana.preparos)

    const folha = montarFolhaDeProducao(semana.quadro, semana.fichasTecnicas, {}, semana.preparos)
    expect(folha.preparos).toEqual(semana.preparos)
    semCamposFinanceiros(folha)
  })

  it("Atendente e Entregador recebem 403", async () => {
    const c = await montarCenarioDeProducao("Produção A")
    for (const papel of ["ATENDENTE", "ENTREGADOR"] as const) {
      await expect(obterProducaoDoPeriodo(c.tenant.id, papel, periodo(1, 1))).rejects.toMatchObject({ status: 403, code: "SEM_PERMISSAO" })
      await expect(obterNecessidadesDoPeriodo(c.tenant.id, papel, periodo(1, 1))).rejects.toMatchObject({ status: 403 })
    }
  })

  it("isola tenants: dois negócios com produtos de mesmo nome não se enxergam", async () => {
    const a = await montarCenarioDeProducao("Produção A")
    const b = await montarCenarioDeProducao("Produção B")
    await a.pedido(1, 3, "CONFIRMADO")
    await b.pedido(1, 10, "CONFIRMADO")

    const doA = await obterProducaoDoPeriodo(a.tenant.id, "DONO", periodo(1, 1))
    const doB = await obterProducaoDoPeriodo(b.tenant.id, "DONO", periodo(1, 1))
    expect(doA.resumo).toMatchObject({ pedidos: 1, unidades: 3 })
    expect(doB.resumo).toMatchObject({ pedidos: 1, unidades: 10 })
    expect(doA.produtos[0]?.produtoId).toBe(a.produtoId)
    expect(doB.produtos[0]?.produtoId).toBe(b.produtoId)

    const vazio = await criarTenantDeTeste("Produção C")
    expect((await obterProducaoDoPeriodo(vazio.tenant.id, "DONO", periodo(1, 1))).produtos).toEqual([])
    expect((await obterNecessidadesDoPeriodo(vazio.tenant.id, "DONO", periodo(1, 1))).necessidades).toEqual([])
  })

  it("não conta pedido duas vezes quando há vários itens do mesmo produto", async () => {
    const c = await montarCenarioDeProducao("Produção A")
    const pedido = await c.pedido(1, 2, "CONFIRMADO")
    await prisma.pedidoItem.create({
      data: { tenantId: c.tenant.id, pedidoId: pedido.id, produtoId: c.produtoId, nomeSnapshot: "Pão", quantidade: 3, precoUnitarioCentavos: 1000, totalCentavos: 3000 },
    })
    const resposta = await obterProducaoDoPeriodo(c.tenant.id, "DONO", periodo(1, 1))
    expect(resposta.resumo).toMatchObject({ pedidos: 1, unidades: 5 })
  })

  it("respeita os limites do intervalo: um dia, 31 dias e período inválido", async () => {
    expect(esquemaPeriodoDeProducao.safeParse({ de: diaDaquiA(0), ate: diaDaquiA(30) }).success).toBe(true)
    expect(esquemaPeriodoDeProducao.safeParse({ de: diaDaquiA(0), ate: diaDaquiA(31) }).success).toBe(false)
    expect(esquemaPeriodoDeProducao.safeParse({ de: diaDaquiA(2), ate: diaDaquiA(1) }).success).toBe(false)
    const c = await montarCenarioDeProducao("Produção A")
    await c.pedido(1, 1, "CONFIRMADO")
    expect((await obterProducaoDoPeriodo(c.tenant.id, "DONO", periodo(1, 1))).resumo.pedidos).toBe(1)
    expect((await obterProducaoDoPeriodo(c.tenant.id, "DONO", periodo(0, 0))).resumo.pedidos).toBe(0)
    expect((await obterProducaoDoPeriodo(c.tenant.id, "DONO", periodo(2, 30))).resumo.pedidos).toBe(0)
  })

  it("não persiste ordem de produção, quantidade produzida nem baixa de estoque", async () => {
    const c = await montarCenarioDeProducao("Produção A")
    await c.pedido(1, 3, "CONFIRMADO")
    await obterProducaoDoPeriodo(c.tenant.id, "DONO", periodo(1, 1))
    await obterNecessidadesDoPeriodo(c.tenant.id, "DONO", periodo(1, 1))
    expect(await prisma.ordemProducao.count()).toBe(0)
    expect(await prisma.movimentacaoEstoque.count()).toBe(0)
    expect(await prisma.listaCompras.count()).toBe(0)
  })
})
