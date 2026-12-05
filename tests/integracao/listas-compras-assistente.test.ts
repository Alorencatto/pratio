import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"

import { prisma } from "@/lib/prisma"
import { esquemaGerarListaCompras, esquemaMarcarComprados } from "@/lib/schemas/lista-compras"
import { prepararAcao, resolverAcao } from "@/lib/services/assistente/acoes"
import { gerarOuAbrirLista, marcarComprados } from "@/lib/services/listas-compras"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

import { limparBanco } from "./ajudantes"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"

const gerar = (de: number, ate: number, extra: Record<string, unknown> = {}) =>
  esquemaGerarListaCompras.parse({ de: diaDaquiA(de), ate: diaDaquiA(ate), ...extra })

const marcar = (itens: { id: string; comprado: boolean }[]) => esquemaMarcarComprados.parse({ itens })

async function cenarioComLista() {
  const c = await montarCenarioDeProducao("Compras Assistente")
  await c.pedido(1, 3, "CONFIRMADO")
  await c.pedido(2, 2, "CONFIRMADO")
  const { criada, lista } = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 2))
  expect(criada).toBe(true)
  return { ...c, lista }
}

describe("lista de compras via assistente (#137)", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)

  it("gera reposição de mínimo em um período sem pedidos", async () => {
    const c = await montarCenarioDeProducao("Reposição sem demanda")
    const db = prismaDoTenant(c.tenant.id)
    await db.estoqueInsumo.create({
      data: { tenantId: c.tenant.id, insumoId: c.farinhaId, qtdeAtual: 100, qtdeMinima: 1500 },
    })
    await db.tenantModulo.upsert({
      where: { tenantId_modulo: { tenantId: c.tenant.id, modulo: "ESTOQUE" } },
      create: { tenantId: c.tenant.id, modulo: "ESTOQUE", ativo: true },
      update: { ativo: true },
    })

    const { lista } = await gerarOuAbrirLista(c.tenant.id, c.ator, gerar(1, 1), { canal: "ASSISTENTE" })

    expect(lista.itens).toHaveLength(1)
    expect(lista.itens[0]).toMatchObject({
      insumoId: c.farinhaId,
      quantidadeNecessaria: 0,
      quantidadeEmEstoque: 100,
      quantidadeAComprar: 1400,
      embalagens: 2,
    })
    const audit = await db.auditLog.findFirstOrThrow({ where: { entidade: "ListaCompras", entidadeId: lista.id } })
    expect(audit.depois).toMatchObject({ canal: "ASSISTENTE" })
  })

  it("prepara, confirma uma vez e desfaz a marcação do assistente", async () => {
    const c = await cenarioComLista()
    const db = prismaDoTenant(c.tenant.id)
    const vinculo = await db.vinculoCanal.create({
      data: {
        tenantId: c.tenant.id,
        userId: c.ator.userId,
        canal: "TELEGRAM",
        usuarioCanal: "301",
        chatId: "301",
      },
    })
    const ctx = {
      tenantId: c.tenant.id,
      userId: c.ator.userId,
      nomeUsuario: "Ana",
      papel: c.ator.papel,
      vinculoId: vinculo.id,
      canal: "TELEGRAM" as const,
      usuarioCanal: "301",
      chatId: "301",
      timezone: "America/Sao_Paulo",
    }
    const entrada = {
      tipo: "LISTA_MARCAR_COMPRADO" as const,
      parametros: { listaId: c.lista.id, itens: [{ insumo: "farinha", comprado: true }] },
    }
    const preparo = await prepararAcao(ctx, entrada, "mensagem-1")
    if (!("acaoId" in preparo) || !preparo.acaoId) throw new Error("A prévia não produziu uma ação.")
    const id = preparo.acaoId
    expect((await prepararAcao(ctx, entrada, "mensagem-1")).acaoId).toBe(id)
    const farinha = c.lista.itens.find((item) => item.nome === "Farinha")!
    const ler = () => db.listaComprasItem.findUniqueOrThrow({ where: { id: farinha.id } })
    expect((await ler()).comprado).toBe(false)
    await expect(resolverAcao({ ...ctx, chatId: "302" }, id, "confirmar")).rejects.toMatchObject({ status: 404 })
    const resultados = await Promise.all([resolverAcao(ctx, id, "confirmar"), resolverAcao(ctx, id, "confirmar")])
    expect(resultados[0]).toEqual(resultados[1])
    expect((await ler()).comprado).toBe(true)
    expect(await db.auditLog.count({ where: { entidadeId: c.lista.id, acao: "MARCAR_COMPRADOS" } })).toBe(1)
    expect(await resolverAcao(ctx, id, "desfazer")).toMatchObject({ status: "DESFEITA" })
    expect((await ler()).comprado).toBe(false)

    const cancelada = await prepararAcao(ctx, entrada, "mensagem-2")
    if (!cancelada.acaoId) throw new Error("A prévia não produziu uma ação.")
    await expect(resolverAcao(ctx, cancelada.acaoId, "cancelar")).resolves.toMatchObject({ status: "CANCELADA" })
    await expect(resolverAcao(ctx, cancelada.acaoId, "confirmar")).rejects.toMatchObject({ code: "ACAO_INDISPONIVEL" })

    const obsoleta = await prepararAcao(ctx, entrada, "mensagem-3")
    if (!obsoleta.acaoId) throw new Error("A prévia não produziu uma ação.")
    await marcarComprados(c.tenant.id, c.ator, c.lista.id, marcar([{ id: farinha.id, comprado: true }]))
    await expect(resolverAcao(ctx, obsoleta.acaoId, "confirmar")).rejects.toMatchObject({ code: "PREVIA_DESATUALIZADA" })
    await marcarComprados(c.tenant.id, c.ator, c.lista.id, marcar([{ id: farinha.id, comprado: false }]))
    await expect(resolverAcao(ctx, obsoleta.acaoId, "confirmar")).rejects.toMatchObject({ code: "ACAO_INDISPONIVEL" })
  })
})
