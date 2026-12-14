import type { Prisma } from "@/lib/generated/prisma/client"
import type { TipoInsumo } from "@/lib/generated/prisma/enums"
import { variacaoDePreco } from "@/lib/domain/variacao-de-preco"
import { custoPorUnidadeBase } from "@/lib/domain/insumo"
import { paraUnidadeBase, unidadeBaseDe, type UnidadeBase } from "@/lib/domain/conversao-unidades"
import { conflito, naoEncontrado, ErroDeNegocio } from "@/lib/http/erros"
import type { DadosInsumo, DadosPrecosEmLote, FiltrosInsumos } from "@/lib/schemas/insumo"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { recalcularCascata } from "@/lib/services/cascata"
import { marcarCalculosNutricionaisDesatualizadosPorInsumos } from "@/lib/services/nutricao"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

/** Campos de exibição e de custo. Custo fica fora da visão de quem não edita o catálogo (seção 8.4). */
const SELECAO_BASE = {
  id: true,
  nome: true,
  tipo: true,
  unidadeBase: true,
  xicaraNaBase: true,
  colherNaBase: true,
  embalagemQtde: true,
  embalagemPrecoCentavos: true,
  custoPorUnidadeBaseCentavos: true,
  fatorCorrecao: true,
  fatorCoccao: true,
  ativo: true,
  exigeValidade: true,
  categoria: { select: { id: true, nome: true } },
  // "Não informado" = nenhuma declaração além de "Não sei" (RF-212, #161).
  _count: { select: { alergenicosDetalhados: { where: { estado: { not: "DESCONHECIDO" } } } } },
} as const

type LinhaDeInsumo = Prisma.InsumoGetPayload<{ select: typeof SELECAO_BASE }>

export interface ItemDeInsumo {
  id: string
  nome: string
  tipo: TipoInsumo
  /** Sempre g, ml ou un: o serviço só grava essas unidades (seção 10.1). */
  xicaraNaBase: number | null
  colherNaBase: number | null
  unidadeBase: UnidadeBase
  embalagemQtde: number
  fatorCorrecao: number
  fatorCoccao: number
  ativo: boolean
  exigeValidade: boolean
  categoria: { id: string; nome: string } | null
  embalagemPrecoCentavos: number | null
  custoPorUnidadeBaseCentavos: number | null
  /** Falso quando o insumo ainda não tem declaração de alergênicos (RF-212). */
  alergenicosInformados: boolean
}

function paraItem(linha: LinhaDeInsumo, verCusto: boolean): ItemDeInsumo {
  return {
    id: linha.id,
    nome: linha.nome,
    tipo: linha.tipo,
    xicaraNaBase: linha.xicaraNaBase?.toNumber() ?? null,
    colherNaBase: linha.colherNaBase?.toNumber() ?? null,
    unidadeBase: linha.unidadeBase as UnidadeBase,
    embalagemQtde: linha.embalagemQtde.toNumber(),
    fatorCorrecao: linha.fatorCorrecao.toNumber(),
    fatorCoccao: linha.fatorCoccao.toNumber(),
    ativo: linha.ativo,
    exigeValidade: linha.exigeValidade,
    categoria: linha.categoria,
    embalagemPrecoCentavos: verCusto ? linha.embalagemPrecoCentavos : null,
    custoPorUnidadeBaseCentavos: verCusto ? linha.custoPorUnidadeBaseCentavos.toNumber() : null,
    alergenicosInformados: linha._count.alergenicosDetalhados > 0,
  }
}

/** Listagem por cursor (seção 11.1). Ordena por nome e desempata pelo id. */
export async function listarInsumos(tenantId: string, filtros: FiltrosInsumos, verCusto: boolean) {
  const db = prismaDoTenant(tenantId)
  const where: Prisma.InsumoWhereInput = {
    ...(filtros.ativo === "todos" ? {} : { ativo: filtros.ativo === "true" }),
    ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
    ...(filtros.categoriaId ? { categoriaId: filtros.categoriaId } : {}),
    ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" } } : {}),
  }
  const linhas = await db.insumo.findMany({
    where,
    select: SELECAO_BASE,
    orderBy: [{ nome: "asc" }, { id: "asc" }],
    take: filtros.limite + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
  })
  const temMais = linhas.length > filtros.limite
  const visiveis = linhas.slice(0, filtros.limite)
  return {
    itens: visiveis.map((l) => paraItem(l, verCusto)),
    proximoCursor: temMais ? (visiveis.at(-1)?.id ?? null) : null,
  }
}

export async function obterInsumo(tenantId: string, id: string, verCusto: boolean): Promise<ItemDeInsumo | null> {
  const linha = await prismaDoTenant(tenantId).insumo.findFirst({ where: { id }, select: SELECAO_BASE })
  return linha ? paraItem(linha, verCusto) : null
}

/** Calcula quantidade na base e custo a partir do que o produtor digitou. Função pura da regra. */
function calcular(dados: DadosInsumo) {
  const qtdeBase = paraUnidadeBase(dados.embalagemQuantidade, dados.unidadeEntrada)
  const custo = custoPorUnidadeBase(dados.embalagemPrecoCentavos, qtdeBase)
  return { qtdeBase, custo, unidadeBase: unidadeBaseDe(dados.unidadeEntrada) }
}

async function garantirNomeLivre(tenantId: string, nome: string, ignorarId?: string) {
  const achado = await prismaDoTenant(tenantId).insumo.findFirst({
    where: { nome, ...(ignorarId ? { NOT: { id: ignorarId } } : {}) },
    select: { id: true },
  })
  if (achado) throw conflito("NOME_EM_USO", "Já existe um insumo com esse nome.")
}

async function garantirCategoria(tenantId: string, categoriaId: string | null) {
  if (!categoriaId) return
  const achada = await prismaDoTenant(tenantId).categoria.findFirst({
    where: { id: categoriaId, tipo: "INSUMO" },
    select: { id: true },
  })
  if (!achada) throw new ErroDeNegocio(422, "CATEGORIA_INVALIDA", "A categoria escolhida não existe.")
}

/** Cadastro (RF-101). O primeiro preço entra no histórico. */
export async function criarInsumo(tenantId: string, userId: string, dados: DadosInsumo): Promise<string> {
  await garantirNomeLivre(tenantId, dados.nome)
  await garantirCategoria(tenantId, dados.categoriaId)
  return prismaDoTenant(tenantId).$transaction((tx) => criarInsumoNaTransacao(tx, tenantId, userId, dados))
}

/** O importador de compras já verifica nome e usa categoria nula. */
export async function criarInsumoNaTransacao(tx: TransacaoDoTenant, tenantId: string, userId: string, dados: DadosInsumo, { adiarPreco = false } = {}) {
  const { qtdeBase, custo, unidadeBase } = calcular(dados)
  const insumo = await tx.insumo.create({
    data: {
      tenantId,
      nome: dados.nome,
      tipo: dados.tipo,
      categoriaId: dados.categoriaId,
      unidadeBase,
      embalagemQtde: qtdeBase.toFixed(3),
      embalagemPrecoCentavos: adiarPreco ? 0 : dados.embalagemPrecoCentavos,
      custoPorUnidadeBaseCentavos: adiarPreco ? "0" : custo.toFixed(6),
      fatorCorrecao: dados.fatorCorrecao.toFixed(3),
      fatorCoccao: dados.fatorCoccao.toFixed(3),
      ativo: dados.ativo,
      exigeValidade: dados.exigeValidade,
    },
    select: { id: true },
  })
  if (!adiarPreco) await tx.insumoPrecoHistorico.create({
    data: {
      tenantId,
      insumoId: insumo.id,
      unidadeBase,
      embalagemQtde: qtdeBase.toFixed(3),
      embalagemPrecoCentavos: dados.embalagemPrecoCentavos,
      custoPorUnidadeBaseCentavos: custo.toFixed(6),
      origem: "MANUAL",
    },
  })
  await tx.auditLog.create({ data: {
    tenantId, userId, entidade: "Insumo", entidadeId: insumo.id, acao: "CRIAR",
  } })
  return insumo.id
}

/**
 * Edição (RF-101, RF-103). Só grava histórico e auditoria quando a embalagem ou o preço mudam:
 * trocar o nome ou os fatores não é alteração de preço (seção 10.2).
 */
export async function atualizarInsumo(tenantId: string, userId: string, id: string, dados: DadosInsumo) {
  const db = prismaDoTenant(tenantId)
  const antes = await db.insumo.findFirst({
    where: { id },
    select: { nome: true, unidadeBase: true, embalagemQtde: true, embalagemPrecoCentavos: true, custoPorUnidadeBaseCentavos: true, fatorCorrecao: true, fatorCoccao: true },
  })
  if (!antes) throw naoEncontrado("Insumo")
  await garantirNomeLivre(tenantId, dados.nome, id)
  await garantirCategoria(tenantId, dados.categoriaId)
  const { qtdeBase, custo, unidadeBase } = calcular(dados)

  const precoMudou =
    antes.unidadeBase !== unidadeBase || antes.embalagemPrecoCentavos !== dados.embalagemPrecoCentavos || antes.embalagemQtde.toNumber() !== qtdeBase
  const nutricaoMudou = antes.unidadeBase !== unidadeBase || antes.fatorCorrecao.toNumber() !== dados.fatorCorrecao || antes.fatorCoccao.toNumber() !== dados.fatorCoccao

  const produtosImpactados = await db.$transaction(async (tx) => {
    if (antes.unidadeBase !== unidadeBase && await tx.estoqueInsumo.findFirst({ where: { insumoId: id }, select: { id: true } })) {
      throw conflito("UNIDADE_COM_ESTOQUE", "A unidade base de um insumo com estoque cadastrado não pode ser alterada.")
    }
    await tx.insumo.update({
      where: { id },
      data: {
        nome: dados.nome,
        tipo: dados.tipo,
        categoriaId: dados.categoriaId,
        unidadeBase,
        ...(antes.unidadeBase !== unidadeBase ? { xicaraNaBase: null, colherNaBase: null } : {}),
        embalagemQtde: qtdeBase.toFixed(3),
        embalagemPrecoCentavos: dados.embalagemPrecoCentavos,
        custoPorUnidadeBaseCentavos: custo.toFixed(6),
        fatorCorrecao: dados.fatorCorrecao.toFixed(3),
        fatorCoccao: dados.fatorCoccao.toFixed(3),
        ativo: dados.ativo,
        exigeValidade: dados.exigeValidade,
      },
    })
    if (precoMudou) {
      await tx.insumoPrecoHistorico.create({
        data: {
          tenantId,
          insumoId: id,
          unidadeBase,
          embalagemQtde: qtdeBase.toFixed(3),
          embalagemPrecoCentavos: dados.embalagemPrecoCentavos,
          custoPorUnidadeBaseCentavos: custo.toFixed(6),
          origem: "MANUAL",
        },
      })
      const impacto = await recalcularCascata(tx as unknown as Prisma.TransactionClient, tenantId, [id])
      if (nutricaoMudou) await marcarCalculosNutricionaisDesatualizadosPorInsumos(tx as unknown as Prisma.TransactionClient, tenantId, [id])
      return impacto
    }
    if (nutricaoMudou) await marcarCalculosNutricionaisDesatualizadosPorInsumos(tx as unknown as Prisma.TransactionClient, tenantId, [id])
    return []
  }, antes.unidadeBase !== unidadeBase ? { isolationLevel: "Serializable" } : undefined)

  if (precoMudou) {
    await registrarAuditoria({
      tenantId,
      userId,
      entidade: "Insumo",
      entidadeId: id,
      acao: "ALTERAR_PRECO",
      antes: { embalagemQtde: antes.embalagemQtde.toNumber(), embalagemPrecoCentavos: antes.embalagemPrecoCentavos },
      depois: { embalagemQtde: qtdeBase, embalagemPrecoCentavos: dados.embalagemPrecoCentavos },
    })
  }
  const variacao = precoMudou && antes.unidadeBase === unidadeBase
    ? variacaoDePreco(antes.custoPorUnidadeBaseCentavos.toString(), custo.toFixed(6)) : null
  const alertas = variacao?.alerta ? [{ nome: dados.nome, percentual: variacao.percentual }] : []
  return { produtosImpactados, alertas }
}

/** Exclusão é desativação (soft delete, seção 9.1): o insumo some das listas, mas segue no histórico das receitas. */
export async function desativarInsumo(tenantId: string, id: string): Promise<void> {
  const db = prismaDoTenant(tenantId)
  const existe = await db.insumo.findFirst({ where: { id }, select: { id: true } })
  if (!existe) throw naoEncontrado("Insumo")
  await db.insumo.update({ where: { id }, data: { ativo: false } })
}

/**
 * Atualização de preços em lote (RF-110). Ignora os itens cujo preço não mudou. Tudo ou nada:
 * se algum id não existir no tenant, nada é gravado.
 */
export async function atualizarPrecosEmLote(tenantId: string, userId: string, dados: DadosPrecosEmLote) {
  const db = prismaDoTenant(tenantId)
  const ids = dados.itens.map((i) => i.id)
  const atuais = await db.insumo.findMany({
    where: { id: { in: ids } },
    select: { id: true, nome: true, unidadeBase: true, embalagemQtde: true, embalagemPrecoCentavos: true, custoPorUnidadeBaseCentavos: true },
  })
  if (atuais.length !== ids.length) throw naoEncontrado("Um ou mais insumos")

  const alterados = dados.itens.flatMap((novo) => {
    const atual = atuais.find((a) => a.id === novo.id)
    if (!atual || atual.embalagemPrecoCentavos === novo.embalagemPrecoCentavos) return []
    const qtde = atual.embalagemQtde.toNumber()
    return [{ id: novo.id, nome: atual.nome, unidadeBase: atual.unidadeBase, custoAnterior: atual.custoPorUnidadeBaseCentavos.toString(), qtde, antes: atual.embalagemPrecoCentavos, depois: novo.embalagemPrecoCentavos, custo: custoPorUnidadeBase(novo.embalagemPrecoCentavos, qtde) }]
  })
  if (alterados.length === 0) return { alterados: 0 }

  const produtosImpactados = await db.$transaction(async (tx) => {
    for (const item of alterados) {
      await tx.insumo.update({
        where: { id: item.id },
        data: { embalagemPrecoCentavos: item.depois, custoPorUnidadeBaseCentavos: item.custo.toFixed(6) },
      })
      await tx.insumoPrecoHistorico.create({
        data: {
          tenantId,
          insumoId: item.id,
          unidadeBase: item.unidadeBase,
          embalagemQtde: item.qtde.toFixed(3),
          embalagemPrecoCentavos: item.depois,
          custoPorUnidadeBaseCentavos: item.custo.toFixed(6),
          origem: "MANUAL",
        },
      })
    }
    return recalcularCascata(tx as unknown as Prisma.TransactionClient, tenantId, alterados.map((item) => item.id))
  })

  for (const item of alterados) {
    await registrarAuditoria({
      tenantId,
      userId,
      entidade: "Insumo",
      entidadeId: item.id,
      acao: "ALTERAR_PRECO",
      antes: { embalagemPrecoCentavos: item.antes },
      depois: { embalagemPrecoCentavos: item.depois },
    })
  }
  const alertas = alterados.flatMap((item) => {
    const variacao = variacaoDePreco(item.custoAnterior, item.custo.toFixed(6))
    return variacao?.alerta ? [{ nome: item.nome, percentual: variacao.percentual }] : []
  })
  return { alterados: alterados.length, produtosImpactados, alertas }
}
