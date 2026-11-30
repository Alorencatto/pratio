import { prisma } from "../../lib/prisma"
import type { TipoCategoria } from "../../lib/generated/prisma/enums"
import type { DadosProduto } from "../../lib/schemas/produto"
import type { DadosReceita } from "../../lib/schemas/receita"
import { criarProduto, atualizarProduto } from "../../lib/services/produtos"
import { criarReceita, atualizarReceita } from "../../lib/services/receitas"
import { CATEGORIA_EMBALAGEM, CATEGORIA_INSUMO, CATEGORIA_PRODUTO, FORNECEDOR, nomes, type InsumoDemo } from "./dados"

async function obterCategoria(tenantId: string, tipo: TipoCategoria, nome: string, ordem: number) {
  return prisma.categoria.upsert({
    where: { tenantId_tipo_nome: { tenantId, tipo, nome } },
    create: { tenantId, tipo, nome, ordem },
    update: { ordem },
    select: { id: true },
  })
}

export async function semearInsumos(tenantId: string) {
  const [categoriaIngredientes, categoriaEmbalagens] = await Promise.all([
    obterCategoria(tenantId, "INSUMO", CATEGORIA_INSUMO, 90),
    obterCategoria(tenantId, "INSUMO", CATEGORIA_EMBALAGEM, 91),
  ])
  const fornecedor = await prisma.fornecedor.upsert({
    where: { tenantId_nome: { tenantId, nome: FORNECEDOR } },
    create: { tenantId, nome: FORNECEDOR, observacoes: "Cadastro criado pelo seed de demonstração." },
    update: { ativo: true },
    select: { id: true },
  })

  const cadastro: InsumoDemo[] = [
    { nome: nomes.farinha, unidadeBase: "G", embalagemQtde: 5000, embalagemPrecoCentavos: 2500, categoriaId: categoriaIngredientes.id },
    { nome: nomes.acucar, unidadeBase: "G", embalagemQtde: 5000, embalagemPrecoCentavos: 2200, categoriaId: categoriaIngredientes.id },
    { nome: nomes.chocolate, unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 1800, categoriaId: categoriaIngredientes.id },
    { nome: nomes.manteiga, unidadeBase: "G", embalagemQtde: 1000, embalagemPrecoCentavos: 12000, categoriaId: categoriaIngredientes.id },
    { nome: nomes.ovo, unidadeBase: "UN", embalagemQtde: 30, embalagemPrecoCentavos: 1800, categoriaId: categoriaIngredientes.id },
    { nome: nomes.caixa, unidadeBase: "UN", embalagemQtde: 50, embalagemPrecoCentavos: 4000, categoriaId: categoriaEmbalagens.id },
  ]

  const ids = new Map<string, string>()
  for (const item of cadastro) {
    const custoUnitario = item.embalagemPrecoCentavos / item.embalagemQtde
    const dados = {
      tipo: item.nome === nomes.caixa ? "EMBALAGEM" as const : "INGREDIENTE" as const,
      categoriaId: item.categoriaId,
      fornecedorPadraoId: fornecedor.id,
      unidadeBase: item.unidadeBase,
      embalagemQtde: item.embalagemQtde.toFixed(3),
      embalagemPrecoCentavos: item.embalagemPrecoCentavos,
      custoPorUnidadeBaseCentavos: custoUnitario.toFixed(6),
      fatorCorrecao: "1.000",
      fatorCoccao: "1.000",
      ativo: true,
    }
    const salvo = await prisma.insumo.upsert({
      where: { tenantId_nome: { tenantId, nome: item.nome } },
      create: { tenantId, nome: item.nome, ...dados },
      update: dados,
      select: { id: true },
    })
    ids.set(item.nome, salvo.id)
  }
  return ids
}

async function salvarReceita(tenantId: string, userId: string, dados: DadosReceita) {
  const existente = await prisma.receita.findFirst({ where: { tenantId, nome: dados.nome }, select: { id: true } })
  return existente ? atualizarReceita(tenantId, userId, existente.id, dados) : criarReceita(tenantId, userId, dados)
}

async function salvarProduto(tenantId: string, userId: string, dados: DadosProduto) {
  const existente = await prisma.produto.findFirst({ where: { tenantId, nome: dados.nome }, select: { id: true } })
  return existente ? atualizarProduto(tenantId, userId, existente.id, dados) : criarProduto(tenantId, userId, dados)
}

export async function semearReceitas(tenantId: string, userId: string, insumos: Map<string, string>) {
  const brownie = await salvarReceita(tenantId, userId, {
    nome: nomes.brownie,
    descricao: "Massa base de brownie para unidades e caixas.",
    modoPreparo: "Misture os secos, incorpore manteiga e ovos, asse até o centro ficar úmido e deixe esfriar.",
    rendimentoQtde: 1000,
    rendimentoUnidade: "G",
    perdaPercent: 8,
    tempoPreparoMin: 45,
    validadeDias: 5,
    ativo: true,
    itens: [
      { insumoId: insumos.get(nomes.farinha)!, quantidade: 350, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get(nomes.acucar)!, quantidade: 250, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
      { insumoId: insumos.get(nomes.chocolate)!, quantidade: 180, unidade: "G", quantidadeEhBruta: true, ordem: 2 },
      { insumoId: insumos.get(nomes.manteiga)!, quantidade: 180, unidade: "G", quantidadeEhBruta: true, ordem: 3 },
      { insumoId: insumos.get(nomes.ovo)!, quantidade: 3, unidade: "UN", quantidadeEhBruta: true, ordem: 4 },
    ],
  })
  const ganache = await salvarReceita(tenantId, userId, {
    nome: nomes.ganache,
    descricao: "Cobertura simples de chocolate.",
    modoPreparo: "Derreta o chocolate com a manteiga em fogo baixo e misture até ficar brilhante.",
    rendimentoQtde: 300,
    rendimentoUnidade: "G",
    perdaPercent: 2,
    tempoPreparoMin: 15,
    validadeDias: 4,
    ativo: true,
    itens: [
      { insumoId: insumos.get(nomes.chocolate)!, quantidade: 200, unidade: "G", quantidadeEhBruta: true, ordem: 0 },
      { insumoId: insumos.get(nomes.manteiga)!, quantidade: 100, unidade: "G", quantidadeEhBruta: true, ordem: 1 },
    ],
  })
  return { brownieId: brownie, ganacheId: ganache }
}

export async function semearProdutos(tenantId: string, userId: string, insumos: Map<string, string>, receitas: { brownieId: string; ganacheId: string }) {
  const categoria = await obterCategoria(tenantId, "PRODUTO", CATEGORIA_PRODUTO, 90)
  const produtos: DadosProduto[] = [
    {
      nome: nomes.brownieIndividual, descricao: "Brownie artesanal individual, com casquinha crocante.", tipo: "DOCE", categoriaId: categoria.id,
      rotuloUnidadeVenda: "unidade", tempoPreparoMin: 5, validadeDias: 5, margemAlvoPercent: 45, precoVendaCentavos: 1500, ativo: true,
      itens: [
        { receitaId: receitas.brownieId, quantidade: 100, unidade: "G", ordem: 0 },
        { insumoId: insumos.get(nomes.caixa)!, quantidade: 1, unidade: "UN", ordem: 1 },
      ],
    },
    {
      nome: nomes.brownieFamilia, descricao: "Brownie grande com cobertura de ganache para compartilhar.", tipo: "DOCE", categoriaId: categoria.id,
      rotuloUnidadeVenda: "unidade", tempoPreparoMin: 10, validadeDias: 5, margemAlvoPercent: 45, precoVendaCentavos: 4200, ativo: true,
      itens: [
        { receitaId: receitas.brownieId, quantidade: 400, unidade: "G", ordem: 0 },
        { receitaId: receitas.ganacheId, quantidade: 80, unidade: "G", ordem: 1 },
        { insumoId: insumos.get(nomes.caixa)!, quantidade: 1, unidade: "UN", ordem: 2 },
      ],
    },
    {
      nome: nomes.caixaBrownies, descricao: "Caixa presenteável com quatro brownies individuais.", tipo: "KIT", categoriaId: categoria.id,
      rotuloUnidadeVenda: "caixa com 4", tempoPreparoMin: 8, validadeDias: 5, margemAlvoPercent: 45, precoVendaCentavos: 5200, ativo: true,
      itens: [
        { receitaId: receitas.brownieId, quantidade: 400, unidade: "G", ordem: 0 },
        { insumoId: insumos.get(nomes.caixa)!, quantidade: 1, unidade: "UN", ordem: 1 },
      ],
    },
  ]
  const ids = new Map<string, string>()
  for (const produto of produtos) ids.set(produto.nome, await salvarProduto(tenantId, userId, produto))
  return ids
}

export async function semearCliente(tenantId: string) {
  return prisma.cliente.upsert({
    where: { tenantId_telefone: { tenantId, telefone: "+5511990000101" } },
    create: { tenantId, nome: nomes.cliente, telefone: "+5511990000101", origem: "MANUAL", observacoes: "Cliente criado pelo seed de demonstração." },
    update: { nome: nomes.cliente, ativo: true },
    select: { id: true },
  })
}
