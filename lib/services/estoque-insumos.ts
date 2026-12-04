import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import Decimal from "decimal.js"
import type { z } from "zod"
import { calcularMovimentacaoEstoque, LIMITE_ESTOQUE } from "@/lib/domain/estoque-insumo"
import { conflito, ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import type { esquemaMinimoEstoque, esquemaMovimentacaoManual } from "@/lib/schemas/estoque"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const TAMANHO_PAGINA = 50

export async function listarEstoqueDeInsumos(tenantId: string, filtros: { busca?: string; cursor?: string } = {}) {
  const db = prismaDoTenant(tenantId)
  const where = { ativo: true, ...(filtros.busca ? { nome: { contains: filtros.busca, mode: "insensitive" as const } } : {}) }
  if (filtros.cursor && !await db.insumo.findFirst({ where: { ...where, id: filtros.cursor }, select: { id: true } })) {
    throw naoEncontrado("Insumo")
  }
  const registros = await db.insumo.findMany({
    where, orderBy: [{ nome: "asc" }, { id: "asc" }], take: TAMANHO_PAGINA + 1,
    ...(filtros.cursor ? { cursor: { id: filtros.cursor }, skip: 1 } : {}),
    select: { id: true, nome: true, unidadeBase: true, estoque: { select: { qtdeAtual: true, qtdeMinima: true } } },
  })
  const itens = registros.slice(0, TAMANHO_PAGINA).map(({ estoque, ...insumo }) => ({
    ...insumo,
    saldo: estoque?.qtdeAtual.toString() ?? "0",
    minimo: estoque?.qtdeMinima.toString() ?? "0",
    abaixoDoMinimo: estoque ? estoque.qtdeAtual.lt(estoque.qtdeMinima) : false,
  }))
  return { itens, proximoCursor: registros.length > TAMANHO_PAGINA ? itens.at(-1)!.id : null }
}

export async function listarMovimentacoesDeInsumo(tenantId: string, insumoId: string, cursor?: string, limite = LIMITE_PADRAO_LISTA) {
  const db = prismaDoTenant(tenantId)
  if (!await db.insumo.findFirst({ where: { id: insumoId }, select: { id: true } })) throw naoEncontrado("Insumo")
  const where = { insumoId, tipoItem: "INSUMO" as const }
  if (cursor && !await db.movimentacaoEstoque.findFirst({ where: { ...where, id: cursor }, select: { id: true } })) {
    throw naoEncontrado("Movimentação")
  }
  const registros = await db.movimentacaoEstoque.findMany({
    where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: limite + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, tipo: true, motivo: true, quantidade: true, saldoAnterior: true, saldoAtual: true, createdAt: true },
  })
  const itens = registros.slice(0, limite).map((m) => ({
    ...m, createdAt: m.createdAt.toISOString(), quantidade: m.quantidade.toString(),
    saldoAnterior: m.saldoAnterior.toString(), saldoAtual: m.saldoAtual.toString(),
  }))
  return { itens, proximoCursor: registros.length > limite ? itens.at(-1)!.id : null }
}

/** RF-801/RF-802: saldo e histórico mudam na mesma transação, com repetição em conflito concorrente. */
export async function registrarMovimentacaoManual(tenantId: string, userId: string, dados: z.infer<typeof esquemaMovimentacaoManual>) {
  const db = prismaDoTenant(tenantId)
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    try {
      return await db.$transaction(async (tx) => {
        const insumo = await tx.insumo.findFirst({ where: { id: dados.insumoId, ativo: true }, select: { unidadeBase: true } })
        if (!insumo) throw naoEncontrado("Insumo ativo")
        if (insumo.unidadeBase === "UN" && !new Decimal(dados.quantidade).isInteger()) {
          throw new ErroDeNegocio(422, "QUANTIDADE_FRACIONARIA", "Para insumos em unidades, informe uma quantidade inteira.")
        }
        const where = { insumoId: dados.insumoId }
        const estoque = await tx.estoqueInsumo.findUnique({ where, select: { qtdeAtual: true } })
        const saldoAnterior = estoque?.qtdeAtual.toString() ?? "0"
        const { saldoAtual, quantidadeMovimentada } = calcularMovimentacaoEstoque(saldoAnterior, dados.tipo, dados.quantidade)
        if (saldoAtual.lt(0)) throw conflito("SALDO_INSUFICIENTE", "O saldo é insuficiente para essa movimentação.")
        if (saldoAtual.gt(LIMITE_ESTOQUE)) throw conflito("SALDO_ACIMA_DO_LIMITE", "A quantidade ultrapassa o limite de saldo.")
        if (quantidadeMovimentada.isZero()) throw conflito("SALDO_INALTERADO", "O saldo informado já corresponde ao estoque.")
        const qtdeAtual = saldoAtual.toFixed(3)
        await tx.estoqueInsumo.upsert({ where, create: { tenantId, ...where, qtdeAtual }, update: { qtdeAtual } })
        const registro = await tx.movimentacaoEstoque.create({
          data: { tenantId, userId, ...where, tipoItem: "INSUMO", tipo: dados.tipo, motivo: dados.motivo, quantidade: quantidadeMovimentada.toFixed(3), saldoAnterior, saldoAtual: qtdeAtual },
          select: { id: true },
        })
        return { id: registro.id, saldoAnterior, saldoAtual: qtdeAtual }
      }, { isolationLevel: "Serializable" })
    } catch (erro) {
      if (typeof erro !== "object" || !erro || !("code" in erro) || !["P2034", "P2002"].includes(String(erro.code))) throw erro
    }
  }
  throw conflito("ESTOQUE_CONCORRENTE", "O estoque mudou durante a operação. Confira o saldo e tente novamente.")
}

export async function salvarMinimoDeInsumo(tenantId: string, userId: string, dados: z.infer<typeof esquemaMinimoEstoque>) {
  const db = prismaDoTenant(tenantId)
  return db.$transaction(async (tx) => {
    const insumo = await tx.insumo.findFirst({ where: { id: dados.insumoId, ativo: true }, select: { unidadeBase: true } })
    if (!insumo) throw naoEncontrado("Insumo ativo")
    if (insumo.unidadeBase === "UN" && !new Decimal(dados.minimo).isInteger()) {
      throw new ErroDeNegocio(422, "QUANTIDADE_FRACIONARIA", "Para insumos em unidades, informe um mínimo inteiro.")
    }
    const where = { insumoId: dados.insumoId }
    const qtdeMinima = new Decimal(dados.minimo).toFixed(3)
    await tx.estoqueInsumo.upsert({ where, create: { tenantId, ...where, qtdeMinima }, update: { qtdeMinima } })
    await tx.auditLog.create({ data: { tenantId, userId, entidade: "Insumo", entidadeId: dados.insumoId, acao: "ALTERAR_ESTOQUE_MINIMO", depois: { qtdeMinima } } })
    return { minimo: qtdeMinima }
  }, { isolationLevel: "Serializable" }).catch((erro: unknown) => {
    if (typeof erro === "object" && erro && "code" in erro && ["P2034", "P2002"].includes(String(erro.code))) {
      throw conflito("ESTOQUE_CONCORRENTE", "O estoque mudou durante a operação. Tente novamente.")
    }
    throw erro
  })
}
