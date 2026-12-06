import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { atualizarInsumo, criarInsumo } from "@/lib/services/insumos"
import { atualizarReceita, criarReceita, listarReceitas, listarSubReceitas, obterReceita } from "@/lib/services/receitas"
import { criarProduto, duplicarProduto, listarProdutos, obterProduto, simularPreco } from "@/lib/services/produtos"
import { criarCliente } from "@/lib/services/clientes"
import { esquemaCliente } from "@/lib/schemas/cliente"
import { esquemaFiltrosReceitas } from "@/lib/schemas/receita"
import { esquemaFiltrosProdutos } from "@/lib/schemas/produto"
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
  it("RF-201: filtra receitas por busca e situação com cursor e tenant", async () => {
    const a = await criarTenantDeTeste("Receitas filtro A")
    const b = await criarTenantDeTeste("Receitas filtro B")
    const insumo = await criarInsumo(a.tenant.id, a.user.id, dadosInsumo("Farinha"))
    const outroInsumo = await criarInsumo(b.tenant.id, b.user.id, dadosInsumo("Farinha"))
    for (const nome of ["Massa A", "Massa B", "Massa C"]) await criarReceita(a.tenant.id, a.user.id, dadosReceita(nome, insumo))
    await criarReceita(a.tenant.id, a.user.id, { ...dadosReceita("Massa inativa", insumo), ativo: false })
    await criarReceita(a.tenant.id, a.user.id, dadosReceita("Bolo", insumo))
    const receitaDeB = await criarReceita(b.tenant.id, b.user.id, dadosReceita("Massa B", outroInsumo))
    const filtros = esquemaFiltrosReceitas.parse({ busca: "MASSA", ativo: "true", limite: "2" })
    const primeira = await listarReceitas(a.tenant.id, filtros, false)
    const segunda = await listarReceitas(a.tenant.id, { ...filtros, cursor: primeira.proximoCursor! }, false)
    expect(primeira.itens.map((item) => item.nome)).toEqual(["Massa A", "Massa B"])
    expect(segunda.itens.map((item) => item.nome)).toEqual(["Massa C"])
    expect(segunda.proximoCursor).toBeNull()
    expect(primeira.total).toBe(3)
    expect(segunda.total).toBe(3)
    expect(primeira.itens[0]?.custoPorRendimentoCentavos).toBeNull()
    expect(primeira.itens.some((item) => item.id === receitaDeB)).toBe(false)
    expect((await listarReceitas(b.tenant.id, filtros, true)).itens.map((item) => item.id)).toEqual([receitaDeB])
    expect((await listarReceitas(a.tenant.id, { ...filtros, ativo: "false" }, true)).itens.map((item) => item.nome)).toEqual(["Massa inativa"])
  })
  it("RF-208: filtra produtos por busca e situação com cursor e tenant", async () => {
    const a = await criarTenantDeTeste("Produtos filtro A")
    const b = await criarTenantDeTeste("Produtos filtro B")
    const insumo = await criarInsumo(a.tenant.id, a.user.id, dadosInsumo("Farinha"))
    const outroInsumo = await criarInsumo(b.tenant.id, b.user.id, dadosInsumo("Farinha"))
    for (const nome of ["Bolo A", "Bolo B", "Bolo C"]) await criarProduto(a.tenant.id, a.user.id, { ...dadosProduto("", insumo), nome, itens: [{ insumoId: insumo, receitaId: null, quantidade: 1, unidade: "G", ordem: 0 }] })
    await criarProduto(a.tenant.id, a.user.id, { ...dadosProduto("", insumo), nome: "Bolo inativo", ativo: false, itens: [{ insumoId: insumo, receitaId: null, quantidade: 1, unidade: "G", ordem: 0 }] })
    await criarProduto(a.tenant.id, a.user.id, { ...dadosProduto("", insumo), nome: "Torta", itens: [{ insumoId: insumo, receitaId: null, quantidade: 1, unidade: "G", ordem: 0 }] })
    const produtoDeB = await criarProduto(b.tenant.id, b.user.id, { ...dadosProduto("", outroInsumo), nome: "Bolo B", itens: [{ insumoId: outroInsumo, receitaId: null, quantidade: 1, unidade: "G", ordem: 0 }] })
    const filtros = esquemaFiltrosProdutos.parse({ busca: "BOLO", ativo: "true", limite: "2" })
    const primeira = await listarProdutos(a.tenant.id, filtros, false)
    const segunda = await listarProdutos(a.tenant.id, { ...filtros, cursor: primeira.proximoCursor! }, false)
    expect(primeira.itens.map((item) => item.nome)).toEqual(["Bolo A", "Bolo B"])
    expect(segunda.itens.map((item) => item.nome)).toEqual(["Bolo C"])
    expect(segunda.proximoCursor).toBeNull()
    expect(primeira.total).toBe(3)
    expect(segunda.total).toBe(3)
    expect(primeira.itens[0]?.custoTotalCentavos).toBeNull()
    expect(primeira.itens.some((item) => item.id === produtoDeB)).toBe(false)
    expect((await listarProdutos(b.tenant.id, filtros, true)).itens.map((item) => item.id)).toEqual([produtoDeB])
    expect((await listarProdutos(a.tenant.id, { ...filtros, ativo: "false" }, true)).itens.map((item) => item.nome)).toEqual(["Bolo inativo"])
  })
  it("RF-201/208: rejeita cursor vazio antes da consulta", () => {
    expect(esquemaFiltrosReceitas.safeParse({ cursor: "" }).success).toBe(false)
    expect(esquemaFiltrosProdutos.safeParse({ cursor: "" }).success).toBe(false)
  })
  it("RF-1006: calcula porções por embalagem e preserva o ajuste manual", async () => {
    const { tenant, user } = await criarTenantDeTeste("Porções")
    const insumo = await criarInsumo(tenant.id, user.id, dadosInsumo("Base"))
    const base: DadosProduto = {
      ...dadosProduto("", insumo),
      nome: "Produto automático",
      itens: [{ insumoId: insumo, receitaId: null, quantidade: 400, unidade: "G", ordem: 0 }],
      pesoLiquidoG: 400,
      porcaoQuantidade: 200,
      porcaoUnidade: "G",
      porcoesPorEmbalagem: null,
    }
    const automatico = await criarProduto(tenant.id, user.id, base)
    expect((await prisma.produto.findUniqueOrThrow({ where: { id: automatico } })).porcoesPorEmbalagem?.toNumber()).toBe(2)

    const manual = await criarProduto(tenant.id, user.id, { ...base, nome: "Produto manual", porcoesPorEmbalagem: 3 })
    expect((await prisma.produto.findUniqueOrThrow({ where: { id: manual } })).porcoesPorEmbalagem?.toNumber()).toBe(3)

    const emMililitros = await criarProduto(tenant.id, user.id, { ...base, nome: "Produto em ml", porcaoUnidade: "ML" })
    expect((await prisma.produto.findUniqueOrThrow({ where: { id: emMililitros } })).porcoesPorEmbalagem).toBeNull()

    const semPeso = await criarProduto(tenant.id, user.id, { ...base, nome: "Produto sem peso", pesoLiquidoG: null })
    expect((await prisma.produto.findUniqueOrThrow({ where: { id: semPeso } })).porcoesPorEmbalagem).toBeNull()
  })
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
    expect(sim.linhas).toEqual(expect.arrayContaining([
      expect.objectContaining({
        origem: "receita",
        nome: "Massa",
        custoCentavos: expect.any(Number),
        detalhes: expect.arrayContaining([expect.objectContaining({ nome: "Farinha", custoCentavos: expect.any(Number) })]),
      }),
      expect.objectContaining({ origem: "insumo", nome: "Caixa", custoCentavos: expect.any(Number) }),
    ]))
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
  it("RF-203 (#167): produto personalizado por cliente, filtros, unicidade por escopo e duplicação", async () => {
    const { tenant, user } = await criarTenantDeTeste("Produtos por cliente")
    const outro = (await criarTenantDeTeste("Produtos por cliente B")).tenant
    const farinha = await criarInsumo(tenant.id, user.id, dadosInsumo("Farinha"))
    const clienteDeOutroTenant = await criarCliente(outro.id, esquemaCliente.parse({ nome: "Cliente B", telefone: "+5511999990100" }))
    const maria = await criarCliente(tenant.id, esquemaCliente.parse({ nome: "Maria", telefone: "+5511999990101" }))
    const joao = await criarCliente(tenant.id, esquemaCliente.parse({ nome: "João", telefone: "+5511999990102" }))
    const item = [{ insumoId: farinha, receitaId: null, quantidade: 100, unidade: "G" as const, ordem: 0 }]
    const generico = await criarProduto(tenant.id, user.id, { ...dadosProduto("", farinha), nome: "Bolo genérico", clienteId: null, itens: item })
    const boloMaria = await criarProduto(tenant.id, user.id, { ...dadosProduto("", farinha), nome: "Bolo personalizado", clienteId: maria.id, itens: item })
    const boloJoao = await criarProduto(tenant.id, user.id, { ...dadosProduto("", farinha), nome: "Bolo personalizado", clienteId: joao.id, itens: item })

    await expect(criarProduto(tenant.id, user.id, { ...dadosProduto("", farinha), nome: "Bolo genérico", clienteId: null, itens: item })).rejects.toMatchObject({ code: "NOME_EM_USO" })
    await expect(criarProduto(tenant.id, user.id, { ...dadosProduto("", farinha), nome: "Bolo personalizado", clienteId: maria.id, itens: item })).rejects.toMatchObject({ code: "NOME_EM_USO" })
    await expect(criarProduto(tenant.id, user.id, { ...dadosProduto("", farinha), nome: "Produto alheio", clienteId: clienteDeOutroTenant.id, itens: item })).rejects.toMatchObject({ code: "NAO_ENCONTRADO" })

    const daMaria = await listarProdutos(tenant.id, esquemaFiltrosProdutos.parse({ clienteId: maria.id, ativo: "todos" }), true)
    expect(daMaria.itens.map((produto) => produto.id)).toEqual([boloMaria])
    expect(daMaria.itens[0]?.cliente).toMatchObject({ id: maria.id, nome: "Maria" })
    const genericos = await listarProdutos(tenant.id, esquemaFiltrosProdutos.parse({ semCliente: "true", ativo: "todos" }), true)
    expect(genericos.itens.map((produto) => produto.id)).toEqual([generico])
    expect(genericos.itens.some((produto) => produto.id === boloJoao)).toBe(false)
    expect(await obterProduto(tenant.id, boloMaria, true)).toMatchObject({ clienteId: maria.id, cliente: { nome: "Maria" } })

    const copia = await duplicarProduto(tenant.id, user.id, boloMaria)
    expect(await obterProduto(tenant.id, copia, true)).toMatchObject({ clienteId: maria.id, nome: "Bolo personalizado (cópia)" })
  })
})
