import { daDataDoBanco, somarDias, type ISODateString } from "@/lib/domain/datas"
import { movimentarLotes } from "./lotes-estoque"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import type { z } from "zod"
import { calcularMovimentacaoEstoque } from "@/lib/domain/estoque-insumo"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import type { esquemaMovimentacaoProduto } from "@/lib/schemas/estoque"
import { prismaDoTenant, type TransacaoDoTenant } from "@/lib/tenant/prisma-tenant"

const LIMITE = 999999999

type FiltrosLista = { busca?: string; situacao?: "todos" | "abaixo"; cursor?: string; limite?: number }

export async function listarEstoqueDeProdutos(tenantId: string, filtros: FiltrosLista = {}) {
  const db = prismaDoTenant(tenantId)
  const limite = filtros.limite ?? LIMITE_PADRAO_LISTA
  const abaixo = filtros.situacao === "abaixo"
  const where = {
    ativo: true,
    ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" as const } } : {}),
    ...(abaixo ? { estoque: { isNot: null } } : {}),
  }
  if (filtros.cursor && !await db.produto.findFirst({ where: { ...where, id: filtros.cursor }, select: { id: true } })) {
    throw naoEncontrado("Produto")
  }

  const itens = []
  let cursor = filtros.cursor
  let esgotou = false
  while (itens.length < limite + 1 && !esgotou) {
    const linhas = await db.produto.findMany({
      where,
      orderBy: [{ nome: "asc" }, { id: "asc" }],
      take: abaixo ? 50 : limite + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: { id: true, nome: true, estoque: { select: { qtdeAtual: true, qtdeMinima: true } } },
    })
    if (linhas.length === 0) break
    for (const { estoque, ...produto } of linhas) {
      const abaixoDoMinimo = Boolean(estoque && estoque.qtdeAtual < estoque.qtdeMinima)
      if (abaixo && !abaixoDoMinimo) continue
      itens.push({
        ...produto,
        unidadeBase: "UN" as const,
        saldo: String(estoque?.qtdeAtual ?? 0),
        minimo: String(estoque?.qtdeMinima ?? 0),
        abaixoDoMinimo,
        controlado: estoque !== null,
      })
      if (itens.length >= limite + 1) break
    }
    cursor = linhas.at(-1)!.id
    esgotou = !abaixo || linhas.length < 50
  }

  const pagina = itens.slice(0, limite)
  return { itens: pagina, proximoCursor: itens.length > limite ? pagina.at(-1)!.id : null }
}

export async function obterItemDeEstoqueProduto(tenantId: string, id: string) {
  const db = prismaDoTenant(tenantId)
  const registro = await db.produto.findFirst({
    where: { id, ativo: true },
    select: { id: true, nome: true, estoque: { select: { qtdeAtual: true, qtdeMinima: true } } },
  })
  if (!registro) throw naoEncontrado("Produto")
  const { estoque, ...produto } = registro
  return {
    ...produto,
    unidadeBase: "UN" as const,
    saldo: String(estoque?.qtdeAtual ?? 0),
    minimo: String(estoque?.qtdeMinima ?? 0),
    abaixoDoMinimo: Boolean(estoque && estoque.qtdeAtual < estoque.qtdeMinima),
    controlado: estoque !== null,
  }
}

export async function listarHistoricoDeProduto(tenantId: string, produtoId: string, cursor?: string, limite = LIMITE_PADRAO_LISTA) {
  const db = prismaDoTenant(tenantId)
  if (!await db.produto.findFirst({ where: { id: produtoId }, select: { id: true } })) throw naoEncontrado("Produto")
  const where = { produtoId, tipoItem: "PRODUTO" as const }
  if (cursor && !await db.movimentacaoEstoque.findFirst({ where: { ...where, id: cursor }, select: { id: true } })) throw naoEncontrado("Movimentação")
  const linhas = await db.movimentacaoEstoque.findMany({
    where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: limite + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, tipo: true, motivo: true, motivoPadrao: true, quantidade: true, saldoAnterior: true, saldoAtual: true, createdAt: true, loteId: true },
  })
  const itens = linhas.slice(0, limite).map((m) => ({
    ...m, quantidade: m.quantidade.toString(), saldoAnterior: m.saldoAnterior.toString(),
    saldoAtual: m.saldoAtual.toString(), createdAt: m.createdAt.toISOString(),
  }))
  return { itens, proximoCursor: linhas.length > limite ? itens.at(-1)!.id : null }
}

interface Movimento {
  tenantId: string
  userId: string | null
  produtoId: string
  tipo: "ENTRADA" | "SAIDA" | "PERDA" | "AJUSTE" | "PRODUCAO"
  motivo: string
  motivoPadrao?: "ERRO_PREPARO" | "SOBRA_DIA" | "VENCIDO" | "ARMAZENAMENTO" | "OUTRO"
  pedidoId?: string
  ordemProducaoId?: string
}

async function registrarSaldo(tx: TransacaoDoTenant, dados: Movimento, anterior: number, atual: number, nome: string, lote?: Parameters<typeof movimentarLotes>[4]) {
  if (atual < 0) throw conflito("SALDO_PRODUTO_INSUFICIENTE", `Estoque insuficiente para ${nome}.`)
  if (atual > LIMITE) throw conflito("SALDO_ACIMA_DO_LIMITE", "A quantidade ultrapassa o limite de saldo.")
  const alterados = await tx.estoqueProduto.updateMany({
    where: { produtoId: dados.produtoId, qtdeAtual: anterior }, data: { qtdeAtual: atual },
  })
  if (!alterados.count) throw conflito("ESTOQUE_CONCORRENTE", "O estoque mudou durante a operação. Confira o saldo e tente novamente.")
  await movimentarLotes(tx, { ...dados, tipoItem: "PRODUTO" }, anterior, atual, {
    ...lote, erroSaldo: "SALDO_PRODUTO_INSUFICIENTE",
  })
  return { saldoAtual: String(atual) }
}

async function exigirProduto(tx: TransacaoDoTenant, produtoId: string) {
  const produto = await tx.produto.findFirst({ where: { id: produtoId, ativo: true }, select: { nome: true, exigeValidade: true } })
  if (!produto) throw naoEncontrado("Produto ativo")
  return produto
}

export async function salvarMinimoDeProduto(tenantId: string, produtoId: string, minimo: string) {
  const db = prismaDoTenant(tenantId)
  return db.$transaction(async (tx) => {
    await exigirProduto(tx, produtoId)
    const qtdeMinima = Number(minimo)
    await tx.estoqueProduto.upsert({ where: { produtoId }, create: { tenantId, produtoId, qtdeMinima }, update: { qtdeMinima } })
    return { minimo, controlado: true }
  })
}

export async function movimentarProduto(tenantId: string, userId: string, dados: z.infer<typeof esquemaMovimentacaoProduto>) {
  return prismaDoTenant(tenantId).$transaction(async (tx) => {
    const { produtoId, tipo, quantidade, motivo, motivoPadrao } = dados
    const { nome, exigeValidade } = await exigirProduto(tx, produtoId)
    await tx.estoqueProduto.createMany({ data: [{ tenantId, produtoId }], skipDuplicates: true })
    const { qtdeAtual } = await tx.estoqueProduto.findUniqueOrThrow({ where: { produtoId } })
    const { saldoAtual } = calcularMovimentacaoEstoque(String(qtdeAtual), tipo, quantidade)
    if (saldoAtual.eq(qtdeAtual) && tipo !== "AJUSTE") throw conflito("SALDO_INALTERADO", "O saldo informado já corresponde ao estoque.")
    return registrarSaldo(
      tx,
      {
        tenantId,
        userId,
        produtoId,
        tipo,
        motivo,
        ...(tipo === "PERDA" && motivoPadrao ? { motivoPadrao } : {}),
      },
      qtdeAtual,
      saldoAtual.toNumber(),
      nome,
      { ...dados, exigeValidade },
    )
  })
}

export async function creditarProdutoDaOrdem(tx: TransacaoDoTenant, tenantId: string, userId: string, ordemProducaoId: string, produtoId: string, quantidade: number, data: Date, lote?: { validade?: ISODateString; codigoLote?: string }) {
  if (!quantidade) return
  const saldo = await tx.estoqueProduto.findUnique({ where: { produtoId }, select: { qtdeAtual: true, produto: { select: { nome: true, exigeValidade: true, validadeDias: true } } } })
  if (!saldo) return
  await registrarSaldo(tx, { tenantId, userId, ordemProducaoId, produtoId, tipo: "PRODUCAO", motivo: "Conclusão da ordem de produção" },
    saldo.qtdeAtual, saldo.qtdeAtual + quantidade, saldo.produto.nome, {
      ...lote, exigeValidade: saldo.produto.exigeValidade,
      validade: lote?.validade ?? (saldo.produto.validadeDias === null ? undefined : somarDias(daDataDoBanco(data), saldo.produto.validadeDias)),
    })
}

export async function movimentarProdutosDoPedido(tx: TransacaoDoTenant, tenantId: string, userId: string | null, pedidoId: string, estornar: boolean) {
  if (!await tx.tenantModulo.findFirst({ where: { modulo: "ESTOQUE", ativo: true }, select: { id: true } })) return
  const baixas = await tx.movimentacaoEstoque.groupBy({
    by: ["produtoId", "loteId"], where: { pedidoId, tipoItem: "PRODUTO", produtoId: { not: null } },
    _sum: { saldoAnterior: true, saldoAtual: true },
  })
  const pendentes = new Map<string, number>()
  const saldosPorLote = baixas.map(({ produtoId, loteId, _sum }) => {
    const quantidade = _sum.saldoAnterior!.minus(_sum.saldoAtual!).toNumber()
    pendentes.set(produtoId!, (pendentes.get(produtoId!) ?? 0) + quantidade)
    return { produtoId: produtoId!, loteId, quantidade }
  })
  let movimentos = saldosPorLote
  if (!estornar) {
    const itens = await tx.pedidoItem.findMany({ where: { pedidoId }, select: { produtoId: true, quantidade: true } })
    const quantidades = new Map<string, number>()
    for (const { produtoId, quantidade } of itens) quantidades.set(produtoId, (quantidades.get(produtoId) ?? 0) + quantidade)
    movimentos = Array.from(quantidades, ([produtoId, quantidade]) => ({
      produtoId, loteId: null, quantidade: quantidade - (pendentes.get(produtoId) ?? 0),
    }))
  }
  for (const { produtoId, loteId, quantidade } of movimentos.sort((a, b) => a.produtoId.localeCompare(b.produtoId))) {
    if (quantidade <= 0) continue
    const saldo = await tx.estoqueProduto.findUnique({ where: { produtoId }, select: { qtdeAtual: true, produto: { select: { nome: true } } } })
    if (!saldo) continue
    await registrarSaldo(tx, {
      tenantId, userId, pedidoId, produtoId,
      tipo: estornar ? "ENTRADA" : "SAIDA",
      motivo: estornar ? "Estorno da baixa do pedido" : "Separação do pedido pronto",
    }, saldo.qtdeAtual, saldo.qtdeAtual + (estornar ? quantidade : -quantidade), saldo.produto.nome, {
      loteId, somenteVigentes: !estornar,
      // Compensa a baixa histórica na mesma chave de agrupamento, mesmo criando um lote.
      estornoSemLote: estornar && loteId === null,
    })
  }
}
