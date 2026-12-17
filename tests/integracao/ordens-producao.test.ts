import { daDataDoBanco, somarDias } from "@/lib/domain/datas"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"
import { PATCH } from "@/app/api/v1/producao/ordens/[id]/itens/route"
import { POST as POST_LOTE } from "@/app/api/v1/producao/ordens/lote/route"
import { GET, POST } from "@/app/api/v1/producao/ordens/route"
import { env } from "@/lib/config/env"
import { MOTIVO_DIVERGENCIA_ESTOQUE } from "@/lib/domain/divergencia-de-estoque"
import { prisma } from "@/lib/prisma"
import { calcularCmv } from "@/lib/services/cmv"
import { registrarMovimentacaoManual } from "@/lib/services/estoque-insumos"
import { obterPainelDeHoje } from "@/lib/services/hoje"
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

  it("aplica entradas rápidas na mesma transação e não duplica ao repetir a conclusão", async () => {
    const { gerar, db, farinhaId, caixaId } = await cenario()
    const ordem = await (await gerar()).json() as OrdemDeProducaoData
    const entrada = {
      concluir: true,
      entradasRapidas: [
        { insumoId: farinhaId, quantidade: "640" },
        { insumoId: caixaId, quantidade: "2" },
      ],
      itens: [{ id: ordem.itens[0]!.id, quantidade: 2 }],
    }

    const primeira = await PATCH(req("PATCH", `${rota}/${ordem.id}/itens`, entrada), {
      params: Promise.resolve({ id: ordem.id }),
    })
    expect(primeira.status).toBe(200)
    const repetida = await PATCH(req("PATCH", `${rota}/${ordem.id}/itens`, entrada), {
      params: Promise.resolve({ id: ordem.id }),
    })
    expect(repetida.status).toBe(200)

    expect(await db.movimentacaoEstoque.count({
      where: { tipo: "ENTRADA", motivo: "Entrada rápida antes de concluir a produção" },
    })).toBe(2)
    expect(await db.movimentacaoEstoque.count({
      where: { ordemProducaoId: ordem.id, tipo: "PRODUCAO" },
    })).toBe(2)
  })

  it("conclui com validade e código de lote e bloqueia produto que exige validade sem ela (#195)", async () => {
    const { db, gerar, farinhaId, caixaId, abastecer, produtoId } = await cenario()
    await db.produto.update({ where: { id: produtoId }, data: { exigeValidade: true, validadeDias: null } })
    await db.estoqueProduto.create({ data: { tenantId: sessao.tenantId, produtoId } })
    await abastecer(farinhaId, "2000")
    await abastecer(caixaId, "5")
    const ordem = await (await gerar()).json() as OrdemDeProducaoData
    const itemId = ordem.itens[0]!.id

    const semValidade = await PATCH(req("PATCH", `${rota}/${ordem.id}/itens`, {
      concluir: true, itens: [{ id: itemId, quantidade: 2, codigoLote: "OP-20261215-1" }],
    }), { params: Promise.resolve({ id: ordem.id }) })
    expect(semValidade.status).toBe(409)
    expect(await semValidade.json()).toMatchObject({ code: "VALIDADE_OBRIGATORIA" })
    expect(await db.loteEstoque.count({ where: { produtoId } })).toBe(0)

    const resposta = await PATCH(req("PATCH", `${rota}/${ordem.id}/itens`, {
      concluir: true,
      itens: [{ id: itemId, quantidade: 2, validade: "2026-12-18", codigoLote: "OP-20261215-1" }],
    }), { params: Promise.resolve({ id: ordem.id }) })
    expect(resposta.status).toBe(200)
    const concluida = await resposta.json() as OrdemDeProducaoData
    expect(concluida.lotes).toMatchObject([
      { produtoId, nome: "Pão", codigo: "OP-20261215-1", validade: "2026-12-18", quantidade: 2 },
    ])
    const lote = await db.loteEstoque.findFirstOrThrow({ where: { produtoId, ordemProducaoId: ordem.id } })
    expect(lote.codigo).toBe("OP-20261215-1")
    expect(daDataDoBanco(lote.validade!)).toBe("2026-12-18")
    expect(lote.quantidade.toNumber()).toBe(2)
  })

  it("conclui com divergência: baixa só o saldo existente, ajusta a diferença e fica visível no Hoje (#196)", async () => {
    const { db, gerar, ler, abastecer, farinhaId, caixaId, tenant } = await cenario()
    await db.tenantModulo.create({ data: { tenantId: tenant.id, modulo: "ESTOQUE", ativo: true } })
    await abastecer(farinhaId, "400")
    await abastecer(caixaId, "5")
    const ordem = await (await gerar()).json() as OrdemDeProducaoData

    const falhou = await atualizar(ordem, 2)
    expect(falhou.status).toBe(409)
    expect(await falhou.json()).toMatchObject({
      code: "SALDO_INSUFICIENTE",
      details: [{
        insumoId: farinhaId, nome: "Farinha", unidade: "G",
        necessario: "640.000", saldo: "400.000", faltante: "240.000", exigeValidade: false,
      }],
    })
    expect(await db.movimentacaoEstoque.count({ where: { ordemProducaoId: ordem.id } })).toBe(0)

    const concluiu = await PATCH(req("PATCH", `${rota}/${ordem.id}/itens`, {
      concluir: true,
      registrarDivergencia: true,
      itens: [{ id: ordem.itens[0]!.id, quantidade: 2 }],
    }), { params: Promise.resolve({ id: ordem.id }) })
    expect(concluiu.status).toBe(200)
    const respondido = await concluiu.text()
    expect(respondido).not.toContain("custo")
    expect(await (await ler()).json()).toMatchObject({ status: "CONCLUIDA" })
    expect((await db.estoqueInsumo.findUniqueOrThrow({ where: { insumoId: farinhaId } })).qtdeAtual.toFixed(3)).toBe("0.000")
    expect((await db.estoqueInsumo.findUniqueOrThrow({ where: { insumoId: caixaId } })).qtdeAtual.toFixed(3)).toBe("3.000")

    const movimentos = await db.movimentacaoEstoque.findMany({
      where: { ordemProducaoId: ordem.id, insumoId: farinhaId, tipo: { in: ["PRODUCAO", "AJUSTE"] } },
      orderBy: { tipo: "asc" },
    })
    expect(movimentos.map((m) => ({
      tipo: m.tipo, motivo: m.motivo,
      quantidade: m.quantidade.toFixed(3),
      saldoAnterior: m.saldoAnterior.toFixed(3),
      saldoAtual: m.saldoAtual.toFixed(3),
    }))).toEqual([
      {
        tipo: "AJUSTE", motivo: MOTIVO_DIVERGENCIA_ESTOQUE,
        quantidade: "240.000", saldoAnterior: "240.000", saldoAtual: "0.000",
      },
      {
        tipo: "PRODUCAO", motivo: null,
        quantidade: "-400.000", saldoAnterior: "400.000", saldoAtual: "0.000",
      },
    ])
    const auditoria = await db.auditLog.findFirstOrThrow({
      where: { acao: "AJUSTE_DIVERGENCIA_PRODUCAO", entidade: "MovimentacaoEstoque" },
    })
    expect(auditoria.depois).toMatchObject({
      motivo: MOTIVO_DIVERGENCIA_ESTOQUE, ordemProducaoId: ordem.id, insumoId: farinhaId, quantidade: "240.000",
    })

    const cmv = await calcularCmv(tenant.id, { de: diaDaquiA(0), ate: diaDaquiA(1) })
    const linhaFarinha = cmv.porInsumo.find((linha) => linha.insumoId === farinhaId)
    expect(linhaFarinha?.quantidadeReal).toBe(640)

    const painelDono = await obterPainelDeHoje(tenant.id, "DONO", diaDaquiA(0))
    expect(painelDono.divergenciasEstoque).toEqual([expect.objectContaining({
      insumoId: farinhaId, nome: "Farinha", unidade: "G", motivo: MOTIVO_DIVERGENCIA_ESTOQUE, quantidade: "240",
    })])
    const painelGerente = await obterPainelDeHoje(tenant.id, "GERENTE", diaDaquiA(0))
    expect(painelGerente.divergenciasEstoque).toHaveLength(1)
    const painelCozinha = await obterPainelDeHoje(tenant.id, "COZINHA", diaDaquiA(0))
    expect(painelCozinha.divergenciasEstoque).toBeUndefined()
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
