import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { atualizarInsumo, criarInsumo } from "@/lib/services/insumos"
import { atualizarReceita, criarReceita, listarReceitas, listarSubReceitas, obterReceita } from "@/lib/services/receitas"
import { criarProduto, obterProduto, simularPreco } from "@/lib/services/produtos"
import { atualizarConfigFinanceira } from "@/lib/services/config-financeira"
import { prisma } from "@/lib/prisma"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import type { DadosInsumo } from "@/lib/schemas/insumo"
import type { DadosReceita } from "@/lib/schemas/receita"
import type { DadosProduto } from "@/lib/schemas/produto"
import { criarTenantDeTeste, limparBanco } from "./ajudantes"

const dadosInsumo = (nome: string, tipo: "INGREDIENTE" | "EMBALAGEM" = "INGREDIENTE"): DadosInsumo => ({ nome, tipo, categoriaId: null, unidadeEntrada: "G", embalagemQuantidade: 500, embalagemPrecoCentavos: 250, fatorCorrecao: 1, fatorCoccao: 1, ativo: true })
const dadosReceita = (nome: string, insumoId: string): DadosReceita => ({ nome, rendimentoQtde: 10, rendimentoUnidade: "UN", perdaPercent: 0, ativo: true, itens: [{ insumoId, subReceitaId: null, quantidade: 500, unidade: "G", quantidadeEhBruta: true, ordem: 0 }] })
const dadosProduto = (receitaId: string, embalagemId: string): DadosProduto => ({ nome: "Bolo individual", tipo: "DOCE", categoriaId: null, rotuloUnidadeVenda: "un", tempoPreparoMin: 6, ativo: true, itens: [{ receitaId, insumoId: null, quantidade: 1, unidade: "UN", ordem: 0 }, { receitaId: null, insumoId: embalagemId, quantidade: 1, unidade: "UN", ordem: 1 }] })

describe("receitas e produtos RF-201 a RF-214", () => {
  beforeAll(limparBanco)
  afterAll(() => prisma.$disconnect())
  beforeEach(limparBanco)
  it("isola receitas por tenant e recalcula o custo por rendimento", async () => {
    const { tenant: a, user } = await criarTenantDeTeste("Receitas A")
    const { tenant: b } = await criarTenantDeTeste("Receitas B")
    const flour = await criarInsumo(a.id, user.id, dadosInsumo("Farinha"))
    const id = await criarReceita(a.id, user.id, dadosReceita("Massa", flour))
    expect((await obterReceita(a.id, id, true))?.custoPorRendimentoCentavos).toBe(25)
    expect((await listarReceitas(b.id, { ativo: "todos", limite: 50 }, true)).itens).toHaveLength(0)
    await expect(obterReceita(b.id, id, true)).resolves.toBeNull()
    await expect(criarReceita(b.id, user.id, dadosReceita("Inválida", flour))).rejects.toMatchObject({ code: "INSUMO_INATIVO" })
  })
  it("RF-202 e RF-008: lista sub-receitas elegíveis e protege custos de itens internos", async () => {
    const { tenant, user } = await criarTenantDeTeste("Ficha")
    const { tenant: outro } = await criarTenantDeTeste("Outro")
    const farinha = await criarInsumo(tenant.id, user.id, dadosInsumo("Farinha"))
    const massa = await criarReceita(tenant.id, user.id, dadosReceita("Massa", farinha))
    const bolo = await criarReceita(tenant.id, user.id, {
      ...dadosReceita("Bolo", farinha),
      itens: [{ insumoId: null, subReceitaId: massa, quantidade: 2, unidade: "UN", quantidadeEhBruta: false, ordem: 0 }],
    })
    expect((await listarSubReceitas(tenant.id)).map((r) => r.id)).toEqual([massa])
    expect(await listarSubReceitas(tenant.id, massa)).toEqual([])
    expect(await listarSubReceitas(outro.id)).toEqual([])
    const recheio = await criarReceita(tenant.id, user.id, dadosReceita("Recheio", farinha))
    await expect(atualizarReceita(tenant.id, user.id, massa, {
      ...dadosReceita("Massa", farinha),
      itens: [{ insumoId: null, subReceitaId: recheio, quantidade: 1, unidade: "UN", quantidadeEhBruta: false, ordem: 0 }],
    })).rejects.toMatchObject({ code: "SUBRECEITA_INVALIDA" })

    expect((await obterReceita(tenant.id, massa, false))?.itens[0]?.insumo?.custoPorUnidadeBaseCentavos).toBeNull()
    expect((await obterReceita(tenant.id, bolo, false))?.itens[0]?.subReceita?.custoPorRendimentoCentavos).toBeNull()
    const caixa = await criarInsumo(tenant.id, user.id, { ...dadosInsumo("Caixa", "EMBALAGEM"), unidadeEntrada: "UN" })
    const produtoId = await criarProduto(tenant.id, user.id, dadosProduto(bolo, caixa))
    expect(await obterProduto(tenant.id, produtoId, false)).toMatchObject({
      custoTotalCentavos: null, margemAlvoPercent: null, precoSugeridoCentavos: null,
    })
  })
  it("calcula produto com receita, embalagem e mão de obra; simula preço", async () => {
    const { tenant, user } = await criarTenantDeTeste("Produto")
    const farinha = await criarInsumo(tenant.id, user.id, dadosInsumo("Farinha"))
    const caixa = await criarInsumo(tenant.id, user.id, { ...dadosInsumo("Caixa", "EMBALAGEM"), embalagemQuantidade: 1, unidadeEntrada: "UN", embalagemPrecoCentavos: 150 })
    const receitaId = await criarReceita(tenant.id, user.id, dadosReceita("Massa", farinha))
    await atualizarConfigFinanceira(tenant.id, user.id, { margemPadraoPercent: 40, taxaPixPercent: 0, taxaCartaoPercent: 3.5, impostoPercent: 0, custoHoraMaoDeObraCentavos: 2000, volumeMensalEstimado: 100, arredondamentoPreco: "NENHUM" })
    const dados = dadosProduto(receitaId, caixa)
    await criarProduto(tenant.id, user.id, dados)
    const sim = await simularPreco(tenant.id, { itens: dados.itens, tempoPreparoMin: 6 })
    expect(sim.custoTotal).toBe(375)
    expect(sim.precoSugeridoCentavos).toBe(664)
    expect(await prismaDoTenant(tenant.id).produto.count()).toBe(1)
  })
  it("recalcula receita e produto em cascata sem alterar o preço praticado", async () => {
    const { tenant, user } = await criarTenantDeTeste("Cascata")
    const farinhaDados = dadosInsumo("Farinha")
    const farinha = await criarInsumo(tenant.id, user.id, farinhaDados)
    const caixa = await criarInsumo(tenant.id, user.id, { ...dadosInsumo("Caixa", "EMBALAGEM"), unidadeEntrada: "UN", embalagemQuantidade: 1, embalagemPrecoCentavos: 150 })
    const receita = await criarReceita(tenant.id, user.id, dadosReceita("Massa", farinha))
    const produto = await criarProduto(tenant.id, user.id, dadosProduto(receita, caixa))
    const antes = await prismaDoTenant(tenant.id).produto.findUniqueOrThrow({ where: { id: produto }, select: { precoVendaCentavos: true } })
    const impacto = await atualizarInsumo(tenant.id, user.id, farinha, { ...farinhaDados, embalagemPrecoCentavos: 300 })
    const novaReceita = await prismaDoTenant(tenant.id).receita.findUniqueOrThrow({ where: { id: receita }, select: { custoTotalCentavos: true, custoPorRendimentoCentavos: true } })
    const novoProduto = await prismaDoTenant(tenant.id).produto.findUniqueOrThrow({ where: { id: produto }, select: { custoTotalCentavos: true, precoVendaCentavos: true } })
    expect(novaReceita.custoTotalCentavos.toNumber()).toBe(300)
    expect(novaReceita.custoPorRendimentoCentavos.toNumber()).toBe(30)
    expect(novoProduto.custoTotalCentavos.toNumber()).toBe(180)
    expect(novoProduto.precoVendaCentavos).toBe(antes.precoVendaCentavos)
    expect(impacto.produtosImpactados).toMatchObject([{ id: produto, custoAntesCentavos: 175, custoDepoisCentavos: 180, precoManual: false }])
  })
})
