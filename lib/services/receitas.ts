import type { Prisma } from "@/lib/generated/prisma/client"
import { custoDaReceita, custoDoItemDeInsumo, custoDoItemDeSubReceita, validarSubReceitas } from "@/lib/domain/receita"
import { paraUnidadeBase, unidadeBaseDe, type UnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { conflito, naoEncontrado, ErroDeNegocio } from "@/lib/http/erros"
import type { DadosReceita, FiltrosReceitas } from "@/lib/schemas/receita"
import { assinaturaDosItensDaReceita } from "@/lib/domain/alergenicos"
import { marcarAlergenicosDesatualizadosPorReceitas } from "@/lib/services/alergenicos"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { recalcularReceitaNutricional } from "@/lib/services/nutricao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const INCLUDE = { itens: { orderBy: { ordem: "asc" as const }, include: { insumo: { select: { id: true, nome: true, tipo: true, unidadeBase: true, custoPorUnidadeBaseCentavos: true, fatorCorrecao: true, ativo: true } }, subReceita: { select: { id: true, nome: true, rendimentoUnidade: true, custoPorRendimentoCentavos: true, ativo: true, itens: { where: { subReceitaId: { not: null } }, select: { id: true } } } } } } }

function n(value: Prisma.Decimal | number | null | undefined): number { return value === null || value === undefined ? 0 : typeof value === "number" ? value : value.toNumber() }

async function calcularEValidar(tenantId: string, receitaId: string, dados: DadosReceita) {
  const db = prismaDoTenant(tenantId)
  const insumoIds = dados.itens.flatMap((i) => i.insumoId ? [i.insumoId] : [])
  const subIds = dados.itens.flatMap((i) => i.subReceitaId ? [i.subReceitaId] : [])
  const [insumos, subs, todasReceitas] = await Promise.all([
    db.insumo.findMany({ where: { id: { in: insumoIds } }, select: { id: true, tipo: true, unidadeBase: true, custoPorUnidadeBaseCentavos: true, fatorCorrecao: true, ativo: true } }),
    db.receita.findMany({ where: { id: { in: subIds }, ativo: true }, select: { id: true, rendimentoUnidade: true, custoPorRendimentoCentavos: true, itens: { where: { subReceitaId: { not: null } }, select: { id: true } } } }),
    db.receita.findMany({ where: { ativo: true, ...(receitaId ? { NOT: { id: receitaId } } : {}) }, select: { id: true, itens: { select: { subReceitaId: true } } } }),
  ])
  if (insumos.length !== insumoIds.length) throw new ErroDeNegocio(422, "INSUMO_INATIVO", "Um ou mais insumos não existem ou estão inativos.")
  if (subs.length !== subIds.length) throw new ErroDeNegocio(422, "SUBRECEITA_INVALIDA", "Uma ou mais sub-receitas não existem ou estão inativas.")
  const mapa = new Map(todasReceitas.map((r) => [r.id, r.itens.map((i) => ({ subReceitaId: i.subReceitaId }))]))
  try {
    validarSubReceitas(receitaId, dados.itens, mapa)
    if (subIds.length && [...mapa.values()].some((itens) => itens.some((item) => item.subReceitaId === receitaId))) {
      throw new Error("Esta receita já é usada como sub-receita e não pode conter outra sub-receita.")
    }
  }
  catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "A estrutura das sub-receitas é inválida."
    throw new ErroDeNegocio(422, mensagem.toLowerCase().includes("ciclo") || mensagem.toLowerCase().includes("ela mesma") ? "CICLO_DE_RECEITA" : "SUBRECEITA_INVALIDA", mensagem)
  }
  const custos = dados.itens.map((item) => {
    if (item.insumoId) {
      const insumo = insumos.find((i) => i.id === item.insumoId)!
      if (unidadeBaseDe(item.unidade as UnidadeDeEntrada) !== insumo.unidadeBase) throw new ErroDeNegocio(422, "UNIDADE_INCOMPATIVEL", "A unidade do item é incompatível com o insumo.")
      const quantidade = paraUnidadeBase(item.quantidade, item.unidade as UnidadeDeEntrada)
      return custoDoItemDeInsumo({ quantidade, unidade: insumo.unidadeBase as UnidadeBase, quantidadeEhBruta: item.quantidadeEhBruta }, { custoPorUnidadeBaseCentavos: n(insumo.custoPorUnidadeBaseCentavos), fatorCorrecao: n(insumo.fatorCorrecao), unidadeBase: insumo.unidadeBase as UnidadeBase }).custoCentavos
    }
    const sub = subs.find((i) => i.id === item.subReceitaId)!
    if (sub.rendimentoUnidade !== unidadeBaseDe(item.unidade as UnidadeDeEntrada)) throw new ErroDeNegocio(422, "UNIDADE_INCOMPATIVEL", "A unidade do item precisa corresponder ao rendimento da sub-receita.")
    return custoDoItemDeSubReceita(paraUnidadeBase(item.quantidade, item.unidade as UnidadeDeEntrada), n(sub.custoPorRendimentoCentavos))
  })
  return custoDaReceita(custos, paraUnidadeBase(dados.rendimentoQtde, dados.rendimentoUnidade as UnidadeDeEntrada), dados.perdaPercent)
}

export async function listarReceitas(tenantId: string, filtros: FiltrosReceitas, verCusto: boolean) {
  const db = prismaDoTenant(tenantId)
  const where = {
    ...(filtros.ativo === "todos" ? {} : { ativo: filtros.ativo === "true" }),
    ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" as const } } : {}),
  }
  const [linhas, total] = await Promise.all([
    db.receita.findMany({
      where,
      orderBy: [{ nome: "asc" }, { id: "asc" }],
      take: filtros.limite + 1,
      ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
      include: { itens: { select: { id: true } } },
    }),
    db.receita.count({ where }),
  ])
  const mais = linhas.length > filtros.limite
  const itens = linhas.slice(0, filtros.limite).map((r) => ({ id: r.id, nome: r.nome, rendimentoQtde: n(r.rendimentoQtde), rendimentoUnidade: r.rendimentoUnidade, quantidadeItens: r.itens.length, custoPorRendimentoCentavos: verCusto ? n(r.custoPorRendimentoCentavos) : null, ativo: r.ativo }))
  return { itens, total, proximoCursor: mais ? itens.at(-1)?.id ?? null : null }
}

/** RF-202: opções de sub-receita válidas para inclusão no editor. */
/** Sub-receitas elegíveis. Com `verCusto`, traz o custo por unidade base do rendimento para o resumo ao vivo (ADR 0038). */
export async function listarSubReceitas(tenantId: string, receitaId?: string, verCusto = false) {
  const linhas = await prismaDoTenant(tenantId).receita.findMany({
    where: { ativo: true, ...(receitaId ? { id: { not: receitaId } } : {}), itens: { none: { subReceitaId: { not: null } } } },
    select: { id: true, nome: true, rendimentoUnidade: true, custoPorRendimentoCentavos: true },
    orderBy: { nome: "asc" },
  })
  return linhas.map(({ custoPorRendimentoCentavos, ...r }) => ({ ...r, custoPorRendimentoCentavos: verCusto ? n(custoPorRendimentoCentavos) : null }))
}

export async function obterReceita(tenantId: string, id: string, verCusto: boolean) {
  const receita = await prismaDoTenant(tenantId).receita.findFirst({ where: { id }, include: INCLUDE })
  if (!receita) return null
  return { ...receita, rendimentoQtde: n(receita.rendimentoQtde), perdaPercent: n(receita.perdaPercent), custoTotalCentavos: verCusto ? n(receita.custoTotalCentavos) : null, custoPorRendimentoCentavos: verCusto ? n(receita.custoPorRendimentoCentavos) : null, itens: receita.itens.map((i) => ({ ...i, insumo: i.insumo ? { ...i.insumo, custoPorUnidadeBaseCentavos: verCusto ? n(i.insumo.custoPorUnidadeBaseCentavos) : null } : null, subReceita: i.subReceita ? { ...i.subReceita, custoPorRendimentoCentavos: verCusto ? n(i.subReceita.custoPorRendimentoCentavos) : null } : null, quantidade: n(i.quantidade), custoCentavos: verCusto ? i.insumo ? n(i.insumo.custoPorUnidadeBaseCentavos) * n(i.quantidade) : n(i.subReceita?.custoPorRendimentoCentavos) * n(i.quantidade) : null })) }
}

export async function calcularReceita(tenantId: string, id: string) {
  const receita = await prismaDoTenant(tenantId).receita.findFirst({ where: { id }, include: { itens: true } })
  if (!receita) return null
  const dados: DadosReceita = { nome: receita.nome, descricao: receita.descricao ?? undefined, modoPreparo: receita.modoPreparo ?? undefined, rendimentoQtde: receita.rendimentoQtde.toNumber(), rendimentoUnidade: receita.rendimentoUnidade, perdaPercent: receita.perdaPercent.toNumber(), tempoPreparoMin: receita.tempoPreparoMin, validadeDias: receita.validadeDias, ativo: receita.ativo, itens: receita.itens.map((item) => ({ insumoId: item.insumoId, subReceitaId: item.subReceitaId, quantidade: item.quantidade.toNumber(), unidade: item.unidade, quantidadeEhBruta: item.quantidadeEhBruta, ordem: item.ordem })) }
  return calcularEValidar(tenantId, id, dados)
}

export async function criarReceita(tenantId: string, userId: string, dados: DadosReceita) { return gravarReceita(tenantId, userId, null, dados) }
export async function atualizarReceita(tenantId: string, userId: string, id: string, dados: DadosReceita) { return gravarReceita(tenantId, userId, id, dados) }

async function gravarReceita(tenantId: string, userId: string, id: string | null, dados: DadosReceita) {
  const db = prismaDoTenant(tenantId)
  const antes = id
    ? await db.receita.findFirst({ where: { id }, select: { id: true, itens: { select: { insumoId: true, subReceitaId: true } } } })
    : null
  if (id && !antes) throw naoEncontrado("Receita")
  const duplicada = await db.receita.findFirst({ where: { nome: dados.nome, ...(id ? { NOT: { id } } : {}) }, select: { id: true } })
  if (duplicada) throw conflito("NOME_EM_USO", "Já existe uma receita com esse nome.")
  const calculo = await calcularEValidar(tenantId, id ?? "", dados)
  const { itens, ...campos } = dados
  const mudouConjuntoDeItens = Boolean(
    id
    && antes
    && assinaturaDosItensDaReceita(antes.itens) !== assinaturaDosItensDaReceita(itens),
  )
  const receitaId = await db.$transaction(async (tx) => {
    const rendimentoBase = paraUnidadeBase(dados.rendimentoQtde, dados.rendimentoUnidade as UnidadeDeEntrada)
    const unidadeBaseRendimento = unidadeBaseDe(dados.rendimentoUnidade as UnidadeDeEntrada)
    const receita = id ? await tx.receita.update({ where: { id }, data: { ...campos, rendimentoQtde: rendimentoBase.toFixed(3), rendimentoUnidade: unidadeBaseRendimento, custoTotalCentavos: calculo.custoTotalCentavos.toFixed(6), custoPorRendimentoCentavos: calculo.custoPorRendimentoCentavos.toFixed(6) }, select: { id: true } }) : await tx.receita.create({ data: { tenantId, ...campos, rendimentoQtde: rendimentoBase.toFixed(3), rendimentoUnidade: unidadeBaseRendimento, custoTotalCentavos: calculo.custoTotalCentavos.toFixed(6), custoPorRendimentoCentavos: calculo.custoPorRendimentoCentavos.toFixed(6) }, select: { id: true } })
    if (id) await tx.receitaItem.deleteMany({ where: { receitaId: id } })
    await tx.receitaItem.createMany({ data: itens.map((item) => ({ tenantId, receitaId: receita.id, insumoId: item.insumoId ?? null, subReceitaId: item.subReceitaId ?? null, quantidade: item.quantidade.toFixed(3), unidade: item.unidade, quantidadeEhBruta: item.quantidadeEhBruta, ordem: item.ordem })) })
    // R5: conjunto de itens da receita mudou → produtos que a usam pedem nova revisão.
    if (mudouConjuntoDeItens) {
      await marcarAlergenicosDesatualizadosPorReceitas(tx as unknown as Prisma.TransactionClient, tenantId, [receita.id])
    }
    return receita.id
  })
  await registrarAuditoria({ tenantId, userId, entidade: "Receita", entidadeId: receitaId, acao: id ? "ATUALIZAR" : "CRIAR" })
  const nutricaoAtiva = await db.tenantModulo.findFirst({ where: { modulo: "NUTRICAO", ativo: true }, select: { id: true } })
  if (nutricaoAtiva) {
    try { await recalcularReceitaNutricional(tenantId, receitaId) } catch { /* rendimento em UN ou sem itens: cache fica ausente */ }
  }
  return receitaId
}

export async function desativarReceita(tenantId: string, id: string) {
  const db = prismaDoTenant(tenantId)
  const receita = await db.receita.findFirst({ where: { id }, select: { id: true } })
  if (!receita) throw naoEncontrado("Receita")
  const [usos, usoProduto] = await Promise.all([db.receitaItem.findMany({ where: { subReceitaId: id, receita: { ativo: true } }, select: { receitaId: true } }), db.produtoItem.findMany({ where: { receitaId: id, produto: { ativo: true } }, select: { produtoId: true } })])
  if (usos.length || usoProduto.length) throw new ErroDeNegocio(409, "EM_USO", "A receita está em uso por itens ativos.", { details: [...usos.map((u) => ({ tipo: "receita", id: u.receitaId })), ...usoProduto.map((u) => ({ tipo: "produto", id: u.produtoId }))] })
  await db.receita.update({ where: { id }, data: { ativo: false } })
}

export async function duplicarReceita(tenantId: string, userId: string, id: string) {
  const receita = await prismaDoTenant(tenantId).receita.findFirst({ where: { id }, include: { itens: true } })
  if (!receita) throw naoEncontrado("Receita")
  return criarReceita(tenantId, userId, { nome: `${receita.nome} (cópia)`, descricao: receita.descricao ?? undefined, modoPreparo: receita.modoPreparo ?? undefined, rendimentoQtde: receita.rendimentoQtde.toNumber(), rendimentoUnidade: receita.rendimentoUnidade, perdaPercent: receita.perdaPercent.toNumber(), tempoPreparoMin: receita.tempoPreparoMin, validadeDias: receita.validadeDias, ativo: true, itens: receita.itens.map((i) => ({ insumoId: i.insumoId, subReceitaId: i.subReceitaId, quantidade: i.quantidade.toNumber(), unidade: i.unidade, quantidadeEhBruta: i.quantidadeEhBruta, ordem: i.ordem })) })
}
