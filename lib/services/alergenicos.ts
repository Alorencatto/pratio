import { createHash } from "node:crypto"

import { paraUnidadeBase, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import { derivarAlergenicos, type ComponenteAlergenico, type RegistroAlergenico } from "@/lib/domain/alergenicos"
import type { Prisma } from "@/lib/generated/prisma/client"
import { naoEncontrado } from "@/lib/http/erros"
import type { DadosAlergenicosInsumo, DadosRevisaoAlergenicosProduto } from "@/lib/schemas/alergenicos"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

function hashEntrada(componentes: readonly ComponenteAlergenico[]) {
  return createHash("sha256").update(JSON.stringify(componentes)).digest("hex")
}

function registrosDoInsumo(insumo: { alergenicosDetalhados: Array<{ chave: string; estado: "CONTEM" | "PODE_CONTER" | "DESCONHECIDO" | "NAO_CONTEM"; origem: "DECLARACAO" | "DERIVADO" | "MANUAL" }> }): RegistroAlergenico[] {
  return insumo.alergenicosDetalhados.map((item) => ({ chave: item.chave as RegistroAlergenico["chave"], estado: item.estado, origem: item.origem }))
}

function rendimentoUtil(receita: { rendimentoQtde: Prisma.Decimal | number; rendimentoUnidade: string; perdaPercent: Prisma.Decimal | number }) {
  const rendimento = paraUnidadeBase(Number(receita.rendimentoQtde), receita.rendimentoUnidade as UnidadeDeEntrada)
  const perda = Number(receita.perdaPercent)
  return rendimento * ((100 - perda) / 100)
}

async function expandirReceita(
  db: ReturnType<typeof prismaDoTenant>,
  receitaId: string,
  fator = 1,
  caminho = new Set<string>(),
): Promise<ComponenteAlergenico[]> {
  if (caminho.has(receitaId)) throw new Error("A composição de ingredientes contém uma referência circular.")
  const receita = await db.receita.findFirst({
    where: { id: receitaId },
    include: { itens: { orderBy: [{ ordem: "asc" }, { id: "asc" }], include: { insumo: { include: { alergenicosDetalhados: true } } } } },
  })
  if (!receita) throw naoEncontrado("Receita")
  const proximo = new Set(caminho).add(receitaId)
  const componentes: ComponenteAlergenico[] = []
  for (const item of receita.itens) {
    const quantidadeBase = paraUnidadeBase(Number(item.quantidade), item.unidade as UnidadeDeEntrada) * fator
    if (item.insumo) {
      componentes.push({ id: item.insumo.id, nome: item.insumo.nome, alergenicos: registrosDoInsumo(item.insumo), quantidade: quantidadeBase })
    } else if (item.subReceitaId) {
      const sub = await db.receita.findFirst({
        where: { id: item.subReceitaId },
        select: { rendimentoQtde: true, rendimentoUnidade: true, perdaPercent: true },
      })
      if (!sub) throw naoEncontrado("Receita")
      const util = rendimentoUtil(sub)
      const subFator = util > 0 ? (quantidadeBase / util) : 0
      componentes.push(...(await expandirReceita(db, item.subReceitaId, subFator, proximo)))
    }
  }
  return componentes
}

function serializar(estado: "PENDENTE" | "REVISADO", ingredientes: string[], alergenicos: Array<{ chave: string; estado: string; origem: string }>, componentesSemRegistro: string[], hash: string | null) {
  return { estado, ingredientes, alergenicos, componentesSemRegistro, hash }
}

export async function obterAlergenicosDoProduto(tenantId: string, produtoId: string) {
  const produto = await prismaDoTenant(tenantId).produto.findFirst({ where: { id: produtoId }, include: { alergenicosDetalhados: { orderBy: { chave: "asc" } } } })
  if (!produto) throw naoEncontrado("Produto")
  return serializar(produto.estadoAlergenico, produto.ingredientesTexto?.split(", ").filter(Boolean) ?? [], produto.alergenicosDetalhados, [], produto.hashAlergenicos)
}

export async function derivarAlergenicosDoProduto(tenantId: string, produtoId: string) {
  const db = prismaDoTenant(tenantId)
  const produto = await db.produto.findFirst({
    where: { id: produtoId },
    include: {
      itens: {
        orderBy: [{ ordem: "asc" }, { id: "asc" }],
        include: {
          insumo: { include: { alergenicosDetalhados: true } },
          receita: { select: { id: true, rendimentoQtde: true, rendimentoUnidade: true, perdaPercent: true } },
        },
      },
      alergenicosDetalhados: { orderBy: { chave: "asc" } },
    },
  })
  if (!produto) throw naoEncontrado("Produto")
  if (produto.estadoAlergenico === "REVISADO") return obterAlergenicosDoProduto(tenantId, produtoId)
  const componentes: ComponenteAlergenico[] = []
  for (const item of produto.itens) {
    if (item.insumo) {
      // Embalagem é item de custo, não ingrediente do rótulo.
      if (item.insumo.tipo === "EMBALAGEM") continue
      componentes.push({
        id: item.insumo.id,
        nome: item.insumo.nome,
        alergenicos: registrosDoInsumo(item.insumo),
        quantidade: paraUnidadeBase(Number(item.quantidade), item.unidade as UnidadeDeEntrada),
      })
    } else if (item.receitaId && item.receita) {
      const util = rendimentoUtil(item.receita)
      const fator = util > 0 ? paraUnidadeBase(Number(item.quantidade), item.unidade as UnidadeDeEntrada) / util : 0
      componentes.push(...(await expandirReceita(db, item.receitaId, fator)))
    }
  }
  const resultado = derivarAlergenicos({ componentes })
  const hash = hashEntrada(componentes)
  await db.$transaction(async (tx) => {
    await tx.produtoAlergenico.deleteMany({ where: { produtoId } })
    if (resultado.alergenicos.length) await tx.produtoAlergenico.createMany({ data: resultado.alergenicos.map((item) => ({ tenantId, produtoId, chave: item.chave, estado: item.estado, origem: "DERIVADO" })) })
    await tx.produto.update({ where: { id: produtoId }, data: { estadoAlergenico: "PENDENTE", hashAlergenicos: hash, alergenicosRevisadoEm: null, ingredientesTexto: resultado.ingredientes.join(", "), alergenicos: resultado.alergenicos.filter((item) => item.estado === "CONTEM" || item.estado === "PODE_CONTER").map((item) => item.chave) } })
  })
  return serializar("PENDENTE", resultado.ingredientes, resultado.alergenicos, resultado.componentesSemRegistro, hash)
}

export async function revisarAlergenicosDoProduto(tenantId: string, userId: string, produtoId: string, dados: DadosRevisaoAlergenicosProduto) {
  const db = prismaDoTenant(tenantId)
  const produto = await db.produto.findFirst({ where: { id: produtoId }, select: { id: true, estadoAlergenico: true, ingredientesTexto: true } })
  if (!produto) throw naoEncontrado("Produto")
  await db.$transaction(async (tx) => {
    await tx.produtoAlergenico.deleteMany({ where: { produtoId } })
    if (dados.alergenicos.length) await tx.produtoAlergenico.createMany({ data: dados.alergenicos.map((item) => ({ tenantId, produtoId, chave: item.chave, estado: item.estado, origem: "MANUAL" })) })
    await tx.produto.update({ where: { id: produtoId }, data: { estadoAlergenico: "REVISADO", hashAlergenicos: hashEntrada(dados.alergenicos as unknown as ComponenteAlergenico[]), alergenicosRevisadoEm: new Date(), ingredientesTexto: dados.ingredientes.join(", "), alergenicos: dados.alergenicos.filter((item) => item.estado === "CONTEM" || item.estado === "PODE_CONTER").map((item) => item.chave) } })
  })
  await registrarAuditoria({ tenantId, userId, entidade: "Produto", entidadeId: produtoId, acao: "REVISAR_ALERGENICOS", antes: { estado: produto.estadoAlergenico, ingredientesTexto: produto.ingredientesTexto }, depois: dados })
  return obterAlergenicosDoProduto(tenantId, produtoId)
}

export async function sobrescreverAlergenicosDoInsumo(tenantId: string, userId: string, insumoId: string, dados: DadosAlergenicosInsumo) {
  const db = prismaDoTenant(tenantId)
  const insumo = await db.insumo.findFirst({ where: { id: insumoId }, select: { id: true } })
  if (!insumo) throw naoEncontrado("Insumo")
  await db.$transaction(async (tx) => {
    await tx.insumoAlergenico.deleteMany({ where: { insumoId } })
    if (dados.alergenicos.length) await tx.insumoAlergenico.createMany({ data: dados.alergenicos.map((item) => ({ tenantId, insumoId, chave: item.chave, estado: item.estado, origem: "DECLARACAO", observacao: item.observacao })) })
    await marcarAlergenicosDesatualizadosPorInsumos(tx as unknown as Prisma.TransactionClient, tenantId, [insumoId])
  })
  await registrarAuditoria({ tenantId, userId, entidade: "Insumo", entidadeId: insumoId, acao: "ATUALIZAR_ALERGENICOS", depois: dados })
  return { ok: true }
}

export async function marcarAlergenicosDesatualizadosPorProduto(tx: Prisma.TransactionClient, tenantId: string, produtoId: string) {
  await tx.produto.updateMany({ where: { tenantId, id: produtoId }, data: { estadoAlergenico: "PENDENTE", alergenicosRevisadoEm: null } })
}

export async function marcarAlergenicosDesatualizadosPorInsumos(tx: Prisma.TransactionClient, tenantId: string, insumoIds: string[]) {
  const produtos = await tx.produto.findMany({ where: { tenantId, OR: [{ itens: { some: { insumoId: { in: insumoIds } } } }, { itens: { some: { receita: { itens: { some: { insumoId: { in: insumoIds } } } } } } }] }, select: { id: true } })
  for (const produto of produtos) await marcarAlergenicosDesatualizadosPorProduto(tx, tenantId, produto.id)
}

/** R5 (#159): troca de itens na receita invalida os produtos que a usam (direto ou como sub-receita). */
export async function marcarAlergenicosDesatualizadosPorReceitas(tx: Prisma.TransactionClient, tenantId: string, receitaIds: string[]) {
  if (!receitaIds.length) return
  const produtos = await tx.produto.findMany({
    where: {
      tenantId,
      OR: [
        { itens: { some: { receitaId: { in: receitaIds } } } },
        { itens: { some: { receita: { itens: { some: { subReceitaId: { in: receitaIds } } } } } } },
      ],
    },
    select: { id: true },
  })
  for (const produto of produtos) await marcarAlergenicosDesatualizadosPorProduto(tx, tenantId, produto.id)
}
