import { randomUUID } from "node:crypto"
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest"

import { GET as cmv } from "@/app/api/v1/financeiro/cmv/route"
import { GET as comprasFichas } from "@/app/api/v1/financeiro/compras-fichas/route"
import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import type { DadosProduto } from "@/lib/schemas/produto"
import { esquemaCriarPedido } from "@/lib/schemas/pedido"
import { prisma } from "@/lib/prisma"
import { registrarCompra } from "@/lib/services/compras-registradas"
import { calcularCmv } from "@/lib/services/cmv"
import { criarInsumo } from "@/lib/services/insumos"
import { criarPedido } from "@/lib/services/pedidos"
import { criarProduto } from "@/lib/services/produtos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { limparBanco } from "./ajudantes"
import { diaDaquiA, montarCenarioDeProducao } from "./ajudantes-producao"

const sessao = vi.hoisted(() => ({
  tenantId: "",
  userId: "",
  papel: "DONO",
  modulos: ["FINANCEIRO", "ESTOQUE"] as string[],
}))
vi.mock("@/lib/auth/contexto", () => ({ obterContexto: async () => sessao, temTenant: () => true }))

const params = { params: Promise.resolve({}) }
const requisicao = (de: string, ate: string) =>
  new Request(`http://localhost/api/v1/financeiro/compras-fichas?de=${de}&ate=${ate}`)
const requisicaoCmv = (de: string, ate: string) =>
  new Request(`http://localhost/api/v1/financeiro/cmv?de=${de}&ate=${ate}`)

async function ativarEstoque(tenantId: string) {
  await prisma.tenantModulo.create({ data: { tenantId, modulo: "ESTOQUE", ativo: true } })
}

async function cenarioFrango(nome: string) {
  const base = await montarCenarioDeProducao(nome)
  const db = prismaDoTenant(base.tenant.id)
  const frangoId = await criarInsumo(base.tenant.id, base.user.id, {
    nome: "Frango",
    tipo: "INGREDIENTE",
    categoriaId: null,
    unidadeEntrada: "KG",
    embalagemQuantidade: 1,
    embalagemPrecoCentavos: 1200,
    fatorCorrecao: 1,
    fatorCoccao: 1,
    ativo: true,
  })
  const produto: DadosProduto = {
    nome: "Frango assado",
    tipo: "OUTRO",
    categoriaId: null,
    rotuloUnidadeVenda: "un",
    tempoPreparoMin: null,
    ativo: true,
    precoVendaCentavos: 4000,
    itens: [{ insumoId: frangoId, receitaId: null, quantidade: 1, unidade: "KG", ordem: 0 }],
  }
  const produtoId = await criarProduto(base.tenant.id, base.user.id, produto)
  const entrega = diaDaquiA(1) as ISODateString
  const hoje = hojeNoFuso("America/Sao_Paulo")
  const periodo = { de: hoje <= entrega ? hoje : entrega, ate: hoje >= entrega ? hoje : entrega }

  async function pedir(quantidade: number) {
    const criado = await criarPedido(
      base.tenant.id,
      base.ator,
      esquemaCriarPedido.parse({
        clienteId: base.cliente.id,
        itens: [{ produtoId, quantidade }],
        tipoEntrega: "RETIRADA",
        dataEntrega: entrega,
        taxaEntregaCentavos: 0,
      }),
    )
    await db.pedido.update({ where: { id: criado.id }, data: { status: "CONFIRMADO" } })
    return criado
  }

  async function comprar(opcoes: { quantidadeKg: string; precoCentavos: number; receber: boolean }) {
    const custoAntes = await db.insumo.findFirstOrThrow({
      where: { id: frangoId },
      select: { custoPorUnidadeBaseCentavos: true, embalagemPrecoCentavos: true },
    })
    const historicoAntes = await db.insumoPrecoHistorico.count({ where: { insumoId: frangoId } })
    const id = randomUUID()
    await registrarCompra(
      base.tenant.id,
      base.user.id,
      {
        id,
        data: periodo.de,
        fornecedorId: null,
        observacoes: "",
        itens: [{
          insumoId: frangoId,
          unidadeBase: "G",
          quantidade: String(Number(opcoes.quantidadeKg) * 1000),
          precoTotalCentavos: opcoes.precoCentavos,
          atualizaCusto: false,
        }],
      },
      opcoes.receber,
    )
    const custoDepois = await db.insumo.findFirstOrThrow({
      where: { id: frangoId },
      select: { custoPorUnidadeBaseCentavos: true, embalagemPrecoCentavos: true },
    })
    expect(custoDepois.custoPorUnidadeBaseCentavos.toString()).toBe(custoAntes.custoPorUnidadeBaseCentavos.toString())
    expect(custoDepois.embalagemPrecoCentavos).toBe(custoAntes.embalagemPrecoCentavos)
    expect(await db.insumoPrecoHistorico.count({ where: { insumoId: frangoId } })).toBe(historicoAntes)
    return id
  }

  return { ...base, db, frangoId, produtoId, entrega, periodo, pedir, comprar }
}

describe("#231 fichas vs compras", () => {
  beforeEach(limparBanco)
  afterAll(() => prisma.$disconnect())

  it("10 kg pedidos e compra recebida de 12 kg; CMV da #189 permanece", async () => {
    const c = await cenarioFrango("Fichas 231")
    await ativarEstoque(c.tenant.id)
    await c.pedir(10)
    await c.comprar({ quantidadeKg: "12", precoCentavos: 18000, receber: true })

    const cmvAntes = await calcularCmv(c.tenant.id, c.periodo)
    Object.assign(sessao, {
      tenantId: c.tenant.id,
      userId: c.user.id,
      papel: "DONO",
      modulos: ["FINANCEIRO", "ESTOQUE"],
    })
    const resposta = await comprasFichas(requisicao(c.periodo.de, c.periodo.ate), params)
    expect(resposta.status).toBe(200)
    const dados = await resposta.json()
    const linha = dados.itens.find((i: { insumoId: string }) => i.insumoId === c.frangoId)
    expect(linha).toMatchObject({
      quantidadePedida: "10000",
      quantidadeRecebida: "12000",
      diferencaQuantidade: "2000",
      valorRecebidoCentavos: 18000,
    })
    expect(dados.comprasReceberamCentavos).toBe(18000)

    const cmvDepois = await calcularCmv(c.tenant.id, c.periodo)
    expect(cmvDepois.teorico.centavos).toBe(cmvAntes.teorico.centavos)
    expect(cmvDepois.real).toEqual(cmvAntes.real)
    const apiCmv = await (await cmv(requisicaoCmv(c.periodo.de, c.periodo.ate), params)).json()
    expect(apiCmv.teorico.centavos).toBe(cmvAntes.teorico.centavos)
    expect(apiCmv.real).toEqual(cmvAntes.real)
  })

  it("compra só lançada não entra", async () => {
    const c = await cenarioFrango("Fichas lancada")
    await ativarEstoque(c.tenant.id)
    await c.pedir(10)
    await c.comprar({ quantidadeKg: "12", precoCentavos: 18000, receber: false })
    Object.assign(sessao, {
      tenantId: c.tenant.id,
      userId: c.user.id,
      papel: "DONO",
      modulos: ["FINANCEIRO", "ESTOQUE"],
    })
    const dados = await (await comprasFichas(requisicao(c.periodo.de, c.periodo.ate), params)).json()
    const linha = dados.itens.find((i: { insumoId: string }) => i.insumoId === c.frangoId)
    expect(linha?.quantidadePedida).toBe("10000")
    expect(linha?.quantidadeRecebida).toBeNull()
    expect(dados.comprasReceberamCentavos).toBe(0)
  })

  it("isola por tenant, bloqueia Cozinha e explica compra sem Estoque", async () => {
    const a = await cenarioFrango("Fichas A")
    const b = await cenarioFrango("Fichas B")
    await ativarEstoque(a.tenant.id)
    await ativarEstoque(b.tenant.id)
    await a.pedir(10)
    await a.comprar({ quantidadeKg: "12", precoCentavos: 18000, receber: true })
    await b.pedir(3)
    await b.comprar({ quantidadeKg: "4", precoCentavos: 5000, receber: true })

    Object.assign(sessao, {
      tenantId: a.tenant.id,
      userId: a.user.id,
      papel: "DONO",
      modulos: ["FINANCEIRO", "ESTOQUE"],
    })
    const dadosA = await (await comprasFichas(requisicao(a.periodo.de, a.periodo.ate), params)).json()
    expect(dadosA.itens.find((i: { insumoId: string }) => i.insumoId === a.frangoId)?.quantidadeRecebida).toBe("12000")
    expect(dadosA.itens.some((i: { insumoId: string }) => i.insumoId === b.frangoId)).toBe(false)

    Object.assign(sessao, { tenantId: b.tenant.id, userId: b.user.id })
    const dadosB = await (await comprasFichas(requisicao(b.periodo.de, b.periodo.ate), params)).json()
    expect(dadosB.itens.find((i: { insumoId: string }) => i.insumoId === b.frangoId)?.quantidadeRecebida).toBe("4000")
    expect(dadosB.comprasReceberamCentavos).toBe(5000)

    sessao.papel = "COZINHA"
    expect((await comprasFichas(requisicao(b.periodo.de, b.periodo.ate), params)).status).toBe(403)

    const semEstoque = await cenarioFrango("Fichas sem estoque")
    await semEstoque.pedir(10)
    Object.assign(sessao, {
      tenantId: semEstoque.tenant.id,
      userId: semEstoque.user.id,
      papel: "DONO",
      modulos: ["FINANCEIRO"],
    })
    const dadosSem = await (await comprasFichas(requisicao(semEstoque.periodo.de, semEstoque.periodo.ate), params)).json()
    expect(dadosSem.estoqueAtivo).toBe(false)
    expect(dadosSem.comprasReceberamCentavos).toBeNull()
    expect(dadosSem.diferencaCentavos).toBeNull()
    expect(dadosSem.motivoCompraIndisponivel).toMatch(/Estoque/)
    expect(JSON.stringify(dadosSem)).not.toMatch(/R\$\s*0,00/)
    const linha = dadosSem.itens.find((i: { insumoId: string }) => i.insumoId === semEstoque.frangoId)
    expect(linha?.quantidadePedida).toBe("10000")
    expect(linha?.quantidadeRecebida).toBeNull()
    expect(dadosSem.fichasPediamCentavos).toBeGreaterThan(0)
  })
})
