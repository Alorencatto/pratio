import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { esquemaGerarListaCompras, esquemaMarcarComprados } from "@/lib/schemas/lista-compras"
import { gerarOuAbrirLista, marcarComprados, obterLista } from "@/lib/services/listas-compras"
import { gerarTextoDaLista } from "@/lib/services/lista-compras-exportacao"
import { obterNecessidadesDoPeriodo } from "@/lib/services/producao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { limparBanco } from "./ajudantes"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"

const gerar = (de: number, ate: number, extra: Record<string, unknown> = {}) =>
  esquemaGerarListaCompras.parse({ de: diaDaquiA(de), ate: diaDaquiA(ate), ...extra })

const marcar = (itens: { id: string; comprado: boolean }[]) => esquemaMarcarComprados.parse({ itens })

async function cenarioComLista() {
  const c = await montarCenarioDeProducao("Compras A")
  await c.pedido(1, 3, "CONFIRMADO")
  await c.pedido(2, 2, "CONFIRMADO")
  const { criada, lista } = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2))
  expect(criada).toBe(true)
  return { ...c, lista }
}

describe("lista de compras snapshot RF-504", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("gera a lista com embalagens, custo e critérios congelados", async () => {
    const { lista } = await cenarioComLista()
    expect(lista).toMatchObject({
      versao: 1,
      status: "RASCUNHO",
      incluirPendentes: false,
      periodo: { de: diaDaquiA(1), ate: diaDaquiA(2) },
      custoEstimadoCentavos: 2500,
      resumo: { itens: 2, comprados: 0 },
    })
    expect(lista.pedidos.quantidade).toBe(2)
    const farinha = lista.itens.find((i) => i.nome === "Farinha")
    expect(farinha).toMatchObject({ unidade: "G", quantidadeNecessaria: 1600, embalagens: 2, comprado: false, custoEstimadoCentavos: 1000 })
    expect(farinha?.embalagem).toEqual({ quantidade: 1000, precoCentavos: 500 })
    expect(lista.titulo).toContain("Compras de")
  })

  it("#44 abate estoque ativo, congela o saldo e inclui apenas faltas no checklist e na exportação", async () => {
    const c = await montarCenarioDeProducao("Compras com estoque")
    await c.pedido(1, 5, "CONFIRMADO")
    const db = prismaDoTenant(c.tenant.id)
    await db.estoqueInsumo.createMany({ data: [
      { tenantId: c.tenant.id, insumoId: c.farinhaId, qtdeAtual: "1100.125" },
      { tenantId: c.tenant.id, insumoId: c.caixaId, qtdeAtual: "8" },
    ] })
    const dados = gerar(1, 1)
    const semEstoque = (await gerarOuAbrirLista(c.tenant.id, c.ator, dados)).lista
    expect(semEstoque.itens.find((item) => item.insumoId === c.farinhaId))
      .toMatchObject({ quantidadeEmEstoque: 0, quantidadeAComprar: 1600, embalagens: 2 })

    await db.tenantModulo.upsert({
      where: { tenantId_modulo: { tenantId: c.tenant.id, modulo: "ESTOQUE" } },
      create: { tenantId: c.tenant.id, modulo: "ESTOQUE", ativo: true }, update: { ativo: true },
    })
    const estimativa = await obterNecessidadesDoPeriodo(c.tenant.id, "COZINHA", dados)
    expect(estimativa.necessidades.find((item) => item.insumoId === c.farinhaId))
      .toMatchObject({ quantidadeAComprar: 499.875, embalagens: 1 })
    const { lista } = await gerarOuAbrirLista(c.tenant.id, c.ator, { ...dados, novaVersao: true })
    const farinha = lista.itens.find((item) => item.insumoId === c.farinhaId)!
    const caixa = lista.itens.find((item) => item.insumoId === c.caixaId)!
    expect(farinha).toMatchObject({ quantidadeNecessaria: 1600, quantidadeEmEstoque: 1100.125, quantidadeAComprar: 499.875, embalagens: 1 })
    expect(caixa).toMatchObject({ quantidadeEmEstoque: 8, quantidadeAComprar: 0, embalagens: 0 })
    expect(lista).toMatchObject({ custoEstimadoCentavos: 500, resumo: { itens: 1, comprados: 0 } })
    const texto = await gerarTextoDaLista(c.tenant.id, "COZINHA", lista.id)
    expect(texto.texto).toContain("Farinha: 499,875 g")
    expect(texto.texto).not.toContain("Caixa")
    await expect(marcarComprados(c.tenant.id, c.ator, lista.id, marcar([{ id: caixa.id, comprado: true }])))
      .rejects.toMatchObject({ code: "ITEM_SEM_COMPRA" })
    expect((await marcarComprados(c.tenant.id, c.ator, lista.id, marcar([{ id: farinha.id, comprado: true }]))).status).toBe("CONCLUIDA")

    await db.estoqueInsumo.update({ where: { insumoId: c.farinhaId }, data: { qtdeAtual: "1600" } })
    const reaberta = await gerarOuAbrirLista(c.tenant.id, c.ator, dados)
    expect(reaberta.lista.itens.find((item) => item.id === farinha.id)?.quantidadeEmEstoque).toBe(1100.125)
    const coberta = await gerarOuAbrirLista(c.tenant.id, c.ator, { ...dados, novaVersao: true })
    expect(coberta.lista).toMatchObject({ status: "CONCLUIDA", custoEstimadoCentavos: 0, resumo: { itens: 0, comprados: 0 } })
    expect((await obterLista(c.tenant.id, "DONO", semEstoque.id)).itens).toEqual(semEstoque.itens)
    expect((await db.estoqueInsumo.findUniqueOrThrow({ where: { insumoId: c.farinhaId } })).qtdeAtual.toNumber()).toBe(1600)
  })

  it("abrir de novo não cria terceira versão; nova versão é explícita e preserva a anterior", async () => {
    const c = await cenarioComLista()
    const reaberta = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2))
    expect(reaberta.criada).toBe(false)
    expect(reaberta.lista.id).toBe(c.lista.id)

    const nova = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2, { novaVersao: true }))
    expect(nova.criada).toBe(true)
    expect(nova.lista.versao).toBe(2)
    expect(nova.lista.id).not.toBe(c.lista.id)
    expect(nova.lista.versoes.map((v) => v.versao)).toEqual([2, 1])

    const aberta = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2))
    expect(aberta).toMatchObject({ criada: false, lista: { id: nova.lista.id, versao: 2 } })
    expect(await prisma.listaCompras.count({ where: { tenantId: c.tenant.id } })).toBe(2)
    // A primeira versão continua legível.
    expect((await obterLista(c.tenant.id, "DONO", c.lista.id)).versao).toBe(1)
  })

  it("lista com pendentes é outra lista, com versão própria", async () => {
    const c = await cenarioComLista()
    await c.pedido(1, 4, "PENDENTE")
    const comPendentes = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2, { incluirPendentes: true }))
    expect(comPendentes).toMatchObject({ criada: true, lista: { versao: 1, incluirPendentes: true } })
    expect(comPendentes.lista.id).not.toBe(c.lista.id)
    expect(comPendentes.lista.itens.find((i) => i.nome === "Farinha")?.quantidadeNecessaria).toBe(2880)
  })

  it("o snapshot não muda depois de alterar pedido, receita, preço ou embalagem", async () => {
    const c = await cenarioComLista()
    const antes = await obterLista(c.tenant.id, "DONO", c.lista.id)
    const db = prismaDoTenant(c.tenant.id)
    await db.pedido.updateMany({ where: {}, data: { status: "CANCELADO" } })
    await db.insumo.update({ where: { id: c.farinhaId }, data: { embalagemPrecoCentavos: 9999, embalagemQtde: "500", nome: "Farinha renomeada" } })
    await db.receitaItem.updateMany({ where: { receitaId: c.receitaId }, data: { quantidade: "900" } })
    expect(await obterLista(c.tenant.id, "DONO", c.lista.id)).toEqual(antes)
    // Reabrir também devolve o mesmo snapshot, não um recálculo.
    const reaberta = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2))
    expect(reaberta.lista).toEqual(antes)
    // Uma nova versão explícita reflete a realidade atual (sem pedidos: não há o que comprar).
    await expect(gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2, { novaVersao: true }))).rejects.toMatchObject({ status: 422, code: "SEM_NECESSIDADE" })
    expect(await prisma.listaCompras.count({ where: { tenantId: c.tenant.id } })).toBe(1)
  })

  it("marcar comprado persiste, altera só o item e deriva o status da lista", async () => {
    const c = await cenarioComLista()
    const [primeiro, segundo] = c.lista.itens
    const parcial = await marcarComprados(c.tenant.id, c.ator, c.lista.id, marcar([{ id: primeiro!.id, comprado: true }]))
    expect(parcial.status).toBe("EM_ANDAMENTO")
    expect(parcial.resumo).toEqual({ itens: 2, comprados: 1 })
    const recarregada = await obterLista(c.tenant.id, "DONO", c.lista.id)
    expect(recarregada.itens.find((i) => i.id === primeiro!.id)?.comprado).toBe(true)
    // Quantidades, embalagens e custos permanecem idênticos.
    expect(recarregada.itens.map(({ comprado: _comprado, ...resto }) => resto)).toEqual(c.lista.itens.map(({ comprado: _comprado, ...resto }) => resto))
    expect("custoEstimadoCentavos" in recarregada && recarregada.custoEstimadoCentavos).toBe("custoEstimadoCentavos" in c.lista && c.lista.custoEstimadoCentavos)

    const completa = await marcarComprados(c.tenant.id, c.ator, c.lista.id, marcar([{ id: segundo!.id, comprado: true }]))
    expect(completa.status).toBe("CONCLUIDA")
    const desfeita = await marcarComprados(c.tenant.id, c.ator, c.lista.id, marcar([{ id: primeiro!.id, comprado: false }, { id: segundo!.id, comprado: false }]))
    expect(desfeita).toMatchObject({ status: "RASCUNHO", resumo: { comprados: 0 } })
  })

  it("nova versão não apaga as marcações da versão anterior", async () => {
    const c = await cenarioComLista()
    await marcarComprados(c.tenant.id, c.ator, c.lista.id, marcar([{ id: c.lista.itens[0]!.id, comprado: true }]))
    const nova = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2, { novaVersao: true }))
    expect(nova.lista.resumo.comprados).toBe(0)
    expect((await obterLista(c.tenant.id, "DONO", c.lista.id)).resumo.comprados).toBe(1)
  })

  it("rejeita item de outra lista, de outro tenant ou inexistente", async () => {
    const a = await cenarioComLista()
    const b = await cenarioComLista()
    const itemDeB = b.lista.itens[0]!.id
    await expect(marcarComprados(a.tenant.id, a.ator, a.lista.id, marcar([{ id: itemDeB, comprado: true }]))).rejects.toMatchObject({ status: 422, code: "ITEM_DE_OUTRA_LISTA" })
    await expect(marcarComprados(a.tenant.id, a.ator, a.lista.id, marcar([{ id: "inexistente", comprado: true }]))).rejects.toMatchObject({ status: 422 })
    // O tenant B não vê a lista do A, nem consegue marcá-la.
    await expect(obterLista(b.tenant.id, "DONO", a.lista.id)).rejects.toMatchObject({ status: 404 })
    await expect(marcarComprados(b.tenant.id, b.ator, a.lista.id, marcar([{ id: a.lista.itens[0]!.id, comprado: true }]))).rejects.toMatchObject({ status: 404 })
    expect((await obterLista(b.tenant.id, "DONO", b.lista.id)).resumo.comprados).toBe(0)
    expect((await obterLista(a.tenant.id, "DONO", a.lista.id)).resumo.comprados).toBe(0)
    // Gerar no tenant B nunca devolve a lista do A, mesmo com período idêntico.
    expect((await gerarOuAbrirLista(b.tenant.id, b.ator, gerar(1, 2))).lista.id).toBe(b.lista.id)
  })

  it("Cozinha lê, gera e marca a lista sem receber nenhum campo financeiro", async () => {
    const c = await cenarioComLista()
    const cozinha = { userId: c.user.id, papel: "COZINHA" as const }
    const texto = (valor: unknown) => JSON.stringify(valor)
    const proibidos = ['"custoEstimadoCentavos"', '"precoCentavos"', "preco", "custo"]
    const semFinanceiro = (valor: unknown) => {
      for (const campo of proibidos) expect(texto(valor).toLowerCase(), campo).not.toContain(campo.toLowerCase().replaceAll('"', ""))
    }

    const lida = await obterLista(c.tenant.id, "COZINHA", c.lista.id)
    semFinanceiro(lida)
    expect(lida.itens.find((i) => i.nome === "Farinha")).toMatchObject({ quantidadeNecessaria: 1600, embalagens: 2, embalagem: { quantidade: 1000 } })

    const reaberta = await gerarOuAbrirLista(c.tenant.id, cozinha, gerar(1, 2))
    expect(reaberta.criada).toBe(false)
    semFinanceiro(reaberta)
    const nova = await gerarOuAbrirLista(c.tenant.id, cozinha, gerar(1, 2, { novaVersao: true }))
    semFinanceiro(nova)
    const marcada = await marcarComprados(c.tenant.id, cozinha, nova.lista.id, marcar([{ id: nova.lista.itens[0]!.id, comprado: true }]))
    semFinanceiro(marcada)
    expect(marcada.resumo.comprados).toBe(1)
  })

  it("Atendente e Entregador recebem 403 em leitura, geração e marcação", async () => {
    const c = await cenarioComLista()
    for (const papel of ["ATENDENTE", "ENTREGADOR"] as const) {
      const ator = { userId: c.user.id, papel }
      await expect(obterLista(c.tenant.id, papel, c.lista.id)).rejects.toMatchObject({ status: 403 })
      await expect(gerarOuAbrirLista(c.tenant.id, ator, gerar(1, 2))).rejects.toMatchObject({ status: 403 })
      await expect(marcarComprados(c.tenant.id, ator, c.lista.id, marcar([{ id: c.lista.itens[0]!.id, comprado: true }]))).rejects.toMatchObject({ status: 403 })
    }
  })

  it("sem pedidos no período não cria lista vazia", async () => {
    const c = await montarCenarioDeProducao("Compras A")
    await expect(gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2))).rejects.toMatchObject({ status: 422, code: "SEM_NECESSIDADE" })
    expect(await prisma.listaCompras.count()).toBe(0)
  })

  it("duas aberturas simultâneas resultam em uma única lista", async () => {
    const c = await montarCenarioDeProducao("Compras A")
    await c.pedido(1, 3, "CONFIRMADO")
    const resultados = await Promise.all([gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 1)), gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 1))])
    expect(new Set(resultados.map((r) => r.lista.id)).size).toBe(1)
    expect(await prisma.listaCompras.count({ where: { tenantId: c.tenant.id } })).toBe(1)
  })

  it("registra auditoria da geração e não mexe em estoque", async () => {
    const c = await cenarioComLista()
    expect(await prisma.auditLog.count({ where: { tenantId: c.tenant.id, entidade: "ListaCompras", acao: "CRIAR", entidadeId: c.lista.id } })).toBe(1)
    expect(await prisma.movimentacaoEstoque.count()).toBe(0)
    const itens = await prisma.listaComprasItem.findMany({ where: { listaId: c.lista.id } })
    expect(itens.every((i) => i.qtdeEmEstoque.toNumber() === 0 && i.qtdeComprar.equals(i.qtdeNecessaria))).toBe(true)
  })
})

describe("integridade do schema da lista RF-504 (S6.3)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("o banco recusa item ligado a lista de outro tenant", async () => {
    const a = await cenarioComLista()
    const b = await cenarioComLista()
    const modelo = await prisma.listaComprasItem.findFirstOrThrow({ where: { listaId: a.lista.id } })
    await expect(
      prisma.listaComprasItem.create({
        data: {
          tenantId: b.tenant.id,
          listaId: a.lista.id,
          insumoId: b.farinhaId,
          unidade: "G",
          qtdeNecessaria: "1",
          qtdeComprar: "1",
          embalagemQtdeSnapshot: "1000",
          embalagemPrecoCentavosSnapshot: 500,
          nomeSnapshot: modelo.nomeSnapshot,
        },
      }),
    ).rejects.toThrow()
  })

  it("o banco recusa valores negativos, embalagem zerada e período invertido", async () => {
    const a = await cenarioComLista()
    const item = { listaId: a.lista.id, tenantId: a.tenant.id }
    await expect(prisma.listaComprasItem.updateMany({ where: item, data: { custoEstimadoCentavos: -1 } })).rejects.toThrow()
    await expect(prisma.listaComprasItem.updateMany({ where: item, data: { embalagemQtdeSnapshot: "0" } })).rejects.toThrow()
    await expect(prisma.listaCompras.update({ where: { id: a.lista.id }, data: { periodoAte: new Date("2000-01-01T00:00:00Z") } })).rejects.toThrow()
  })

  it("permite várias versões do mesmo período, mas não duas com o mesmo número", async () => {
    const a = await cenarioComLista()
    await gerarOuAbrirLista(a.tenant.id, a.ator, gerar(1, 2, { novaVersao: true }))
    await gerarOuAbrirLista(a.tenant.id, a.ator, gerar(1, 2, { novaVersao: true }))
    const versoes = await prisma.listaCompras.findMany({ where: { tenantId: a.tenant.id }, orderBy: { versao: "asc" }, select: { versao: true } })
    expect(versoes.map((v) => v.versao)).toEqual([1, 2, 3])
    const base = await prisma.listaCompras.findFirstOrThrow({ where: { tenantId: a.tenant.id, versao: 1 } })
    await expect(
      prisma.listaCompras.create({
        data: { tenantId: a.tenant.id, titulo: "duplicada", periodoDe: base.periodoDe, periodoAte: base.periodoAte, incluirPendentes: base.incluirPendentes, versao: 1 },
      }),
    ).rejects.toThrow()
  })

  it("apagar a lista apaga seus itens e nada mais", async () => {
    const a = await cenarioComLista()
    const b = await cenarioComLista()
    await prisma.listaCompras.delete({ where: { id: a.lista.id } })
    expect(await prisma.listaComprasItem.count({ where: { listaId: a.lista.id } })).toBe(0)
    expect(await prisma.listaComprasItem.count({ where: { listaId: b.lista.id } })).toBeGreaterThan(0)
  })
})
