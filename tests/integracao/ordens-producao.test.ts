import { daDataDoBanco, somarDias } from "@/lib/domain/datas"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { PATCH } from "@/app/api/v1/producao/ordens/[id]/itens/route"
import { POST as POST_LOTE } from "@/app/api/v1/producao/ordens/lote/route"
import { GET, POST } from "@/app/api/v1/producao/ordens/route"
import { env } from "@/lib/config/env"
import { prisma } from "@/lib/prisma"
import { registrarMovimentacaoManual } from "@/lib/services/estoque-insumos"
import type { OrdemDeProducaoData } from "@/lib/services/ordens-producao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"

const sessao = vi.hoisted(() => ({ tenantId: "", userId: "", papel: "COZINHA", modulos: ["ESTOQUE"] }))
vi.mock("@/lib/auth/contexto", () => ({
  obterContexto: async () => sessao,
  temTenant: () => true,
}))

const rota = "/api/v1/producao/ordens"
const params = { params: Promise.resolve({}) }

function req(method: string, path = rota, dados?: unknown) {
  const origem = new URL(env().APP_URL).origin
  return new Request(new URL(path, origem), { method, headers: { Origin: origem }, body: JSON.stringify(dados) })
}

async function cenario() {
  const base = await montarCenarioDeProducao("Cozinha de teste")
  Object.assign(sessao, { tenantId: base.tenant.id, userId: base.user.id, papel: "COZINHA", modulos: ["ESTOQUE"] })
  await base.pedido(1, 3, "CONFIRMADO")
  await base.pedido(1, 5, "PENDENTE")

  const db = prismaDoTenant(base.tenant.id)
  const data = diaDaquiA(1)
  const gerar = () => POST(req("POST", rota, { data }), params)
  const ler = () => GET(req("GET", `${rota}?data=${data}`), params)
  const abastecer = (insumoId: string, quantidade: string) => registrarMovimentacaoManual(base.tenant.id, base.user.id, {
    insumoId, quantidade, tipo: "ENTRADA", motivo: "Estoque inicial",
  })
  return { ...base, db, gerar, ler, abastecer }
}

function atualizar(ordem: OrdemDeProducaoData, quantidade: number, concluir = true, id = ordem.itens[0]!.id) {
  return PATCH(req("PATCH", `${rota}/${ordem.id}/itens`, { concluir, itens: [{ id, quantidade }] }), {
    params: Promise.resolve({ id: ordem.id }),
  })
}

describe("RF-505/803 ordens de produção e baixa de insumos", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("congela o plano do dia, salva a produção e desconta uma vez pela quantidade real", async () => {
    const { db, gerar, ler, abastecer, farinhaId, caixaId, produtoId } = await cenario()
    const respostas = await Promise.all([gerar(), gerar()])
    expect(respostas.map(({ status }) => status)).toEqual([200, 200])
    const [ordem, outra] = await Promise.all(respostas.map((r) => r.json())) as OrdemDeProducaoData[]
    expect(outra).toEqual(ordem)
    expect(ordem!.itens).toMatchObject([{ qtdePlanejada: 3 }])
    expect(await db.ordemProducao.count()).toBe(1)

    await db.produto.update({ where: { id: produtoId }, data: { exigeValidade: true, validadeDias: 3 } })
    await db.estoqueProduto.create({ data: { tenantId: sessao.tenantId, produtoId } })
    await abastecer(farinhaId, "2000")
    await abastecer(caixaId, "5")
    await db.produtoItem.updateMany({ where: { produtoId, insumoId: farinhaId }, data: { quantidade: 500 } })
    const salva = await atualizar(ordem!, 2, false)
    expect(await salva.json()).toMatchObject({ status: "EM_ANDAMENTO" })
    expect(await db.movimentacaoEstoque.count({ where: { tipo: "PRODUCAO" } })).toBe(0)

    const concluidas = await Promise.all([atualizar(ordem!, 2), atualizar(ordem!, 2)])
    expect(concluidas.map(({ status }) => status)).toEqual([200, 200])
    expect(await (await ler()).json()).toMatchObject({ status: "CONCLUIDA", itens: [{ qtdeProduzida: 2 }] })
    expect(await db.movimentacaoEstoque.count({ where: { tipo: "PRODUCAO", ordemProducaoId: ordem!.id } })).toBe(3)
    expect((await db.estoqueProduto.findUniqueOrThrow({ where: { produtoId } })).qtdeAtual).toBe(2)
    expect((await db.estoqueInsumo.findUniqueOrThrow({ where: { insumoId: farinhaId } })).qtdeAtual.toString()).toBe("1360")
    expect((await db.estoqueInsumo.findUniqueOrThrow({ where: { insumoId: caixaId } })).qtdeAtual.toString()).toBe("3")
    const lote = await db.loteEstoque.findFirstOrThrow({ where: { produtoId, ordemProducaoId: ordem!.id } })
    expect(lote.quantidade.toNumber()).toBe(2)
    expect(daDataDoBanco(lote.validade!)).toBe(somarDias(ordem!.data, 3))
    expect((await atualizar(ordem!, 3)).status).toBe(409)
  })

  it("mantém ordem e saldo intactos quando falta um insumo e permite tentar novamente", async () => {
    const { gerar, ler, db, farinhaId, caixaId, abastecer } = await cenario()
    const ordem = await (await gerar()).json() as OrdemDeProducaoData
    await abastecer(farinhaId, "1000")
    const falhou = await atualizar(ordem, 2)
    expect(falhou.status).toBe(409)
    expect(await falhou.json()).toMatchObject({ code: "SALDO_INSUFICIENTE" })
    expect(await (await ler()).json()).toEqual(ordem)
    expect(await db.movimentacaoEstoque.count({ where: { tipo: "PRODUCAO" } })).toBe(0)
    expect((await db.estoqueInsumo.findFirstOrThrow()).qtdeAtual.toString()).toBe("1000")
    await abastecer(caixaId, "2")
    expect((await atualizar(ordem, 2)).status).toBe(200)
  })

  it("isola ordens, valida IDs de itens e exige permissão e módulo", async () => {
    const { gerar, ler } = await cenario()
    const ordem = await (await gerar()).json() as OrdemDeProducaoData
    expect((await atualizar(ordem, 1, true, "item-de-outra-ordem")).status).toBe(409)
    sessao.papel = "ATENDENTE"
    expect((await gerar()).status).toBe(403)
    expect((await atualizar(ordem, 1)).status).toBe(403)
    sessao.papel = "COZINHA"
    sessao.modulos = []
    expect((await ler()).status).toBe(403)
    const outro = await criarTenantDeTeste("Outro negócio")
    Object.assign(sessao, { tenantId: outro.tenant.id, userId: outro.user.id, modulos: ["ESTOQUE"] })
    expect(await (await ler()).json()).toBeNull()
    expect((await gerar()).status).toBe(409)
    expect((await atualizar(ordem, 1)).status).toBe(404)
  })
})

describe("RF-510 ordens de produção em lote no período", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("cria uma ordem por dia com plano, ignora dias vazios e é idempotente", async () => {
    const base = await montarCenarioDeProducao("Lote da semana")
    Object.assign(sessao, { tenantId: base.tenant.id, userId: base.user.id, papel: "COZINHA", modulos: ["ESTOQUE"] })
    await base.pedido(1, 2, "CONFIRMADO")
    await base.pedido(3, 4, "CONFIRMADO")
    const de = diaDaquiA(1)
    const ate = diaDaquiA(3)
    const rotaLote = "/api/v1/producao/ordens/lote"
    const gerarLote = () => POST_LOTE(req("POST", rotaLote, { de, ate, incluirPendentes: false }), params)

    const primeira = await gerarLote()
    expect(primeira.status).toBe(200)
    expect(await primeira.json()).toMatchObject({
      criadas: 2,
      jaExistiam: 0,
      semProducao: 1,
    })
    expect(await prismaDoTenant(base.tenant.id).ordemProducao.count()).toBe(2)

    const segunda = await gerarLote()
    expect(segunda.status).toBe(200)
    expect(await segunda.json()).toMatchObject({
      criadas: 0,
      jaExistiam: 2,
      semProducao: 1,
    })
    expect(await prismaDoTenant(base.tenant.id).ordemProducao.count()).toBe(2)
  })

  it("exige Estoque e papel de produção; rejeita período com mais de 7 dias", async () => {
    const base = await montarCenarioDeProducao("Lote sem permissão")
    Object.assign(sessao, { tenantId: base.tenant.id, userId: base.user.id, papel: "COZINHA", modulos: ["ESTOQUE"] })
    const de = diaDaquiA(1)
    const rotaLote = "/api/v1/producao/ordens/lote"
    const gerarLote = (corpo: unknown) => POST_LOTE(req("POST", rotaLote, corpo), params)

    sessao.papel = "ATENDENTE"
    expect((await gerarLote({ de, ate: diaDaquiA(2) })).status).toBe(403)
    sessao.papel = "COZINHA"
    sessao.modulos = []
    expect((await gerarLote({ de, ate: diaDaquiA(2) })).status).toBe(403)
    sessao.modulos = ["ESTOQUE"]
    const longo = await gerarLote({ de, ate: diaDaquiA(8) })
    expect(longo.status).toBe(422)
  })
})
