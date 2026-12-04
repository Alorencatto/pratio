import Decimal from "decimal.js"

import type { Prisma } from "@/lib/generated/prisma/client"
import { calcularNutricao, type ComponenteNutricional, type EntradaNutriente } from "@/lib/domain/nutricao"
import { ErroDeNegocio, naoEncontrado } from "@/lib/http/erros"
import { hashEntradaNutricional } from "@/lib/services/hash-entrada-nutricional"
import { serializarCalculoNutricional } from "@/lib/services/calculos-nutricionais"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const MACROS = {
  calorias: "calorias",
  proteinas: "proteinas",
  carboidratos: "carboidratos",
  gorduras: "gorduras",
  fibras: "fibras",
  sodio: "sodioMg",
} as const

type InsumoNutricional = Prisma.InsumoGetPayload<{
  include: {
    alimentoReferencia: { include: { nutrientes: { include: { nutriente: true } } } }
    nutrientes: { include: { nutriente: true } }
  }
}>

export type ItemNutricional = Prisma.ProdutoItemGetPayload<{
  include: {
    insumo: { include: { alimentoReferencia: { include: { nutrientes: { include: { nutriente: true } } } }, nutrientes: { include: { nutriente: true } } } }
    receita: true
  }
}>

export type NutrienteCatalogo = { id: string; chave: string; unidade: "KCAL" | "G" | "MG" | "UG" }

function montarNutrientes(insumo: InsumoNutricional, catalogo: readonly NutrienteCatalogo[]): EntradaNutriente[] {
  const referencia = new Map(insumo.alimentoReferencia?.nutrientes.map((item) => [item.nutrienteId, item]) ?? [])
  const overrides = new Map(insumo.nutrientes.map((item) => [item.nutrienteId, item]))
  const catalogoPorId = new Map(catalogo.map((item) => [item.id, item]))
  const ids = new Set([...catalogoPorId.keys(), ...referencia.keys(), ...overrides.keys()])

  const nutrientes: EntradaNutriente[] = []
  for (const nutrienteId of ids) {
    const item = overrides.get(nutrienteId) ?? referencia.get(nutrienteId)
    const catalogado = catalogoPorId.get(nutrienteId)
    if (item) nutrientes.push({ chave: item.nutriente.chave, valor: item.valor, estado: item.estado, unidade: item.unidade })
    else if (catalogado) nutrientes.push({ chave: catalogado.chave, valor: null, estado: "DESCONHECIDO", unidade: catalogado.unidade })
  }
  return nutrientes.sort((a, b) => a.chave.localeCompare(b.chave))
}

export function unidadeNutricional(unidade: "G" | "KG" | "ML" | "L" | "UN") {
  if (unidade === "KG") return { unidade: "G" as const, fator: new Decimal(1000) }
  if (unidade === "L") return { unidade: "ML" as const, fator: new Decimal(1000) }
  return { unidade, fator: new Decimal(1) }
}

export function componenteDoInsumo(insumo: InsumoNutricional, catalogo: readonly NutrienteCatalogo[], quantidade: { toString(): string }, unidade: "G" | "KG" | "ML" | "L" | "UN"): ComponenteNutricional {
  const normalizada = unidadeNutricional(unidade)
  return {
    id: insumo.id,
    nome: insumo.nome,
    quantidade: new Decimal(quantidade.toString()).mul(normalizada.fator).toString(),
    unidade: normalizada.unidade,
    quantidadeEhBruta: true,
    fatorCorrecao: insumo.fatorCorrecao,
    fatorCoccao: insumo.fatorCoccao,
    baseNutricional: insumo.alimentoReferencia?.baseNutricional ?? insumo.baseNutricional,
    nutrientes: montarNutrientes(insumo, catalogo),
  }
}

function quantidadeEscalada(quantidade: { toString(): string }, fator: { toString(): string }) {
  return new Decimal(quantidade.toString()).mul(fator.toString()).toString()
}

export async function carregarInsumo(db: ReturnType<typeof prismaDoTenant>, insumoId: string) {
  return db.insumo.findFirst({
    where: { id: insumoId },
    include: {
      alimentoReferencia: { include: { nutrientes: { include: { nutriente: true } } } },
      nutrientes: { include: { nutriente: true } },
    },
  })
}

export async function expandirReceita(
  db: ReturnType<typeof prismaDoTenant>,
  receitaId: string,
  catalogo: readonly NutrienteCatalogo[],
  fator: { toString(): string },
  caminho: Set<string>,
): Promise<Array<{ id: string; quantidade: { toString(): string }; unidade: "G" | "KG" | "ML" | "L" | "UN"; componente: ComponenteNutricional }>> {
  if (caminho.has(receitaId)) throw new Error("A composição nutricional contém uma referência circular.")
  const receita = await db.receita.findFirst({
    where: { id: receitaId },
    include: { itens: true },
  })
  if (!receita) throw naoEncontrado("Receita")
  const proximoCaminho = new Set(caminho).add(receitaId)
  const rendimento = receita.rendimentoQtde.toString()
  const itens: Array<{ id: string; quantidade: { toString(): string }; unidade: "G" | "KG" | "ML" | "L" | "UN"; componente: ComponenteNutricional }> = []
  for (const item of receita.itens.sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id))) {
    const escala = quantidadeEscalada(item.quantidade, fator).toString()
    const quantidadeRelativa = new Decimal(escala).div(rendimento).toString()
    if (item.insumoId) {
      const insumo = await carregarInsumo(db, item.insumoId)
      if (!insumo) throw naoEncontrado("Insumo")
      itens.push({ id: item.id, quantidade: item.quantidade, unidade: item.unidade, componente: componenteDoInsumo(insumo, catalogo, quantidadeRelativa, item.unidade) })
    } else if (item.subReceitaId) {
      itens.push(...(await expandirReceita(db, item.subReceitaId, catalogo, { toString: () => quantidadeRelativa }, proximoCaminho)))
    }
  }
  return itens
}

function estadoPersistido(estado: "COMPLETO" | "INCOMPLETO") {
  return estado
}

/** Marca caches derivados como obsoletos sem executar o recálculo dentro da transação de origem. RF-209. */
export async function marcarCalculosNutricionaisDesatualizados(
  tx: Prisma.TransactionClient,
  tenantId: string,
  produtoIds: string[],
) {
  if (produtoIds.length === 0) return
  await tx.calculoNutricional.updateMany({
    where: { tenantId, produtoId: { in: produtoIds }, estado: { in: ["COMPLETO", "INCOMPLETO"] } },
    data: { estado: "DESATUALIZADO" },
  })
}

/** Propaga mudança de composição/fator aos produtos que dependem do insumo. RF-209. */
export async function marcarCalculosNutricionaisDesatualizadosPorInsumos(
  tx: Prisma.TransactionClient,
  tenantId: string,
  insumoIds: string[],
) {
  if (insumoIds.length === 0) return
  const produtos = await tx.produto.findMany({
    where: {
      tenantId,
      OR: [
        { itens: { some: { insumoId: { in: insumoIds } } } },
        { itens: { some: { receita: { itens: { some: { insumoId: { in: insumoIds } } } } } } },
      ],
    },
    select: { id: true },
  })
  await marcarCalculosNutricionaisDesatualizados(tx, tenantId, produtos.map((produto) => produto.id))
  const receitas = await receitasAtingidas(tx, tenantId, insumoIds)
  if (receitas.length) {
    await tx.calculoNutricional.updateMany({
      where: { tenantId, receitaId: { in: receitas }, estado: { in: ["COMPLETO", "INCOMPLETO"] } },
      data: { estado: "DESATUALIZADO" },
    })
  }
}

async function receitasAtingidas(db: Prisma.TransactionClient, tenantId: string, insumoIds: string[]) {
  const diretas = await db.receitaItem.findMany({
    where: { tenantId, insumoId: { in: insumoIds } },
    select: { receitaId: true },
  })
  const ids = new Set(diretas.map((item) => item.receitaId))
  let fronteira = [...ids]
  for (let nivel = 0; nivel < 5 && fronteira.length > 0; nivel += 1) {
    const pais = await db.receitaItem.findMany({
      where: { tenantId, subReceitaId: { in: fronteira } },
      select: { receitaId: true },
    })
    fronteira = pais.map((item) => item.receitaId).filter((id) => !ids.has(id))
    for (const id of fronteira) ids.add(id)
  }
  return [...ids]
}

export async function recalcularDependentesDoInsumo(tenantId: string, insumoIds: string[]) {
  const db = prismaDoTenant(tenantId) as unknown as Prisma.TransactionClient
  const receitas = await receitasAtingidas(db, tenantId, insumoIds)
  const produtos = await db.produto.findMany({
    where: {
      OR: [
        { itens: { some: { insumoId: { in: insumoIds } } } },
        { itens: { some: { receita: { itens: { some: { insumoId: { in: insumoIds } } } } } } },
      ],
    },
    select: { id: true },
  })
  for (const receitaId of receitas) {
    try { await recalcularReceitaNutricional(tenantId, receitaId) } catch { /* permanece desatualizado */ }
  }
  for (const produto of produtos) {
    try { await recalcularProdutoNutricional(tenantId, produto.id) } catch { /* permanece desatualizado */ }
  }
}

export async function obterCalculoNutricional(tenantId: string, produtoId: string, tipo: "produto" | "receita" = "produto") {
  const calculo = await prismaDoTenant(tenantId).calculoNutricional.findFirst({
    where: tipo === "produto" ? { produtoId } : { receitaId: produtoId },
    include: { nutrientes: { include: { nutriente: true }, orderBy: { nutriente: { ordem: "asc" } } } },
  })
  return calculo ? serializarCalculoNutricional(calculo) : null
}

/** Recalcula o cache nutricional de uma receita pelo rendimento total. RF-209/RF-1001. */
export async function recalcularReceitaNutricional(tenantId: string, receitaId: string) {
  const db = prismaDoTenant(tenantId)
  const receita = await db.receita.findFirst({ where: { id: receitaId }, select: { id: true, rendimentoQtde: true, rendimentoUnidade: true } })
  if (!receita) throw naoEncontrado("Receita")
  if (receita.rendimentoUnidade === "UN") throw new ErroDeNegocio(422, "RENDIMENTO_EM_UNIDADE", "O rendimento precisa estar em g, kg, ml ou l para calcular a nutrição.")
  const nutrientes = await db.nutriente.findMany({ orderBy: { ordem: "asc" }, select: { id: true, chave: true, unidade: true } })
  const unidadeFinal = unidadeNutricional(receita.rendimentoUnidade)
  if (unidadeFinal.unidade === "UN") throw new ErroDeNegocio(422, "RENDIMENTO_EM_UNIDADE", "O rendimento precisa estar em g, kg, ml ou l para calcular a nutrição.")
  const itens = await expandirReceita(db, receita.id, nutrientes, receita.rendimentoQtde, new Set())
  if (itens.length === 0) throw new ErroDeNegocio(422, "RECEITA_SEM_ITENS", "A receita precisa ter ao menos um ingrediente ou subreceita para calcular a nutrição.")
  let resultado
  try { resultado = calcularNutricao({ componentes: itens.map((item) => item.componente), porcoes: 1, quantidadeFinal: new Decimal(receita.rendimentoQtde.toString()).mul(unidadeFinal.fator).toString(), unidadeFinal: unidadeFinal.unidade }) }
  catch (erro) { throw new ErroDeNegocio(422, "CALCULO_NUTRICIONAL_INVALIDO", erro instanceof Error ? erro.message : "Não foi possível calcular a nutrição desta receita.") }
  const quantidadeFinal = resultado.quantidadeFinal
  if (!quantidadeFinal) throw new ErroDeNegocio(422, "CALCULO_NUTRICIONAL_INVALIDO", "O cálculo nutricional não determinou a quantidade final.")
  const hash = hashEntradaNutricional({ produtoId: receita.id, porcoes: new Decimal(1), quantidadeFinal, itens })
  const porChave = new Map(nutrientes.map((nutriente) => [nutriente.chave, nutriente]))
  const linhas = [...resultado.porPorcao.entries()].map(([chave, valor]) => ({ chave, valor, nutriente: porChave.get(chave) })).filter((item) => item.nutriente)
  const calculo = await db.$transaction(async (tx) => {
    const salvo = await tx.calculoNutricional.upsert({
      where: { receitaId: receita.id },
      update: { estado: estadoPersistido(resultado.estado), quantidadeFinal: quantidadeFinal.toString(), unidadeFinal: resultado.unidadeFinal, porcoes: "1", hashEntrada: hash, faltantes: resultado.faltantes, calculadoEm: new Date() },
      create: { tenantId, receitaId: receita.id, estado: estadoPersistido(resultado.estado), quantidadeFinal: quantidadeFinal.toString(), unidadeFinal: resultado.unidadeFinal, porcoes: "1", hashEntrada: hash, faltantes: resultado.faltantes, calculadoEm: new Date() },
    })
    await tx.calculoNutricionalNutriente.deleteMany({ where: { calculoId: salvo.id } })
    if (linhas.length) await tx.calculoNutricionalNutriente.createMany({ data: linhas.map((linha) => ({ tenantId, calculoId: salvo.id, nutrienteId: linha.nutriente?.id as string, valorPorPorcao: linha.valor.valor?.toString() ?? null, valorPor100: resultado.por100.get(linha.chave)?.valor?.toString() ?? null, estado: linha.valor.estado, unidade: linha.valor.unidade })) })
    return tx.calculoNutricional.findUniqueOrThrow({ where: { id: salvo.id }, include: { nutrientes: { include: { nutriente: true }, orderBy: { nutriente: { ordem: "asc" } } } } })
  })
  return { ...serializarCalculoNutricional(calculo), quantidadeFinal: quantidadeFinal.toFixed(3), unidadeFinal: resultado.unidadeFinal, porcoes: "1.000" }
}

/** Recalcula o cache nutricional de um produto sem misturar custo ou preço. RF-209/RF-1001. */
export async function recalcularProdutoNutricional(tenantId: string, produtoId: string) {
  const db = prismaDoTenant(tenantId)
  const produto = await db.produto.findFirst({
    where: { id: produtoId },
    include: {
      itens: { orderBy: { ordem: "asc" }, include: { insumo: { include: { alimentoReferencia: { include: { nutrientes: { include: { nutriente: true } } } }, nutrientes: { include: { nutriente: true } } } }, receita: true } },
    },
  })
  if (!produto) throw naoEncontrado("Produto")

  const nutrientes = await db.nutriente.findMany({ orderBy: { ordem: "asc" }, select: { id: true, chave: true, unidade: true } })

  const itens: Array<{ id: string; quantidade: { toString(): string }; unidade: "G" | "KG" | "ML" | "L" | "UN"; componente: ComponenteNutricional }> = []
  for (const item of produto.itens as ItemNutricional[]) {
    if (item.insumo) {
      // Embalagem compõe custo do produto, não a nutrição: não entra em macros nem no rótulo.
      if (item.insumo.tipo === "EMBALAGEM") continue
      itens.push({ id: item.id, quantidade: item.quantidade, unidade: item.unidade, componente: componenteDoInsumo(item.insumo, nutrientes, item.quantidade, item.unidade) })
    } else if (item.receita) {
      itens.push(...(await expandirReceita(db, item.receita.id, nutrientes, item.quantidade, new Set())))
    }
  }
  if (itens.length === 0) throw new Error("O produto precisa ter ao menos um ingrediente ou receita para calcular nutrição.")

  const entrada = {
    componentes: itens.map((item) => item.componente),
    porcoes: produto.porcoesPorEmbalagem ?? 1,
    quantidadeFinal: produto.pesoLiquidoG ?? undefined,
    unidadeFinal: produto.pesoLiquidoG ? "G" as const : undefined,
  }
  const resultado = calcularNutricao(entrada)
  const quantidadeFinal = resultado.quantidadeFinal
  if (!quantidadeFinal) throw new Error("O cálculo nutricional não determinou a quantidade final.")
  const hash = hashEntradaNutricional({ produtoId, porcoes: produto.porcoesPorEmbalagem, quantidadeFinal: produto.pesoLiquidoG, itens })
  const porChave = new Map(nutrientes.map((nutriente) => [nutriente.chave, nutriente]))
  const linhas = [...resultado.porPorcao.entries()].map(([chave, valor]) => ({ chave, valor, nutriente: porChave.get(chave) })).filter((item) => item.nutriente)

  const calculo = await db.$transaction(async (tx) => {
    const salvo = await tx.calculoNutricional.upsert({
      where: { produtoId },
      update: {
        estado: estadoPersistido(resultado.estado),
        quantidadeFinal: quantidadeFinal.toString(),
        unidadeFinal: resultado.unidadeFinal,
        porcoes: produto.porcoesPorEmbalagem?.toString() ?? "1",
        hashEntrada: hash,
        faltantes: resultado.faltantes,
        calculadoEm: new Date(),
      },
      create: {
        tenantId,
        produtoId,
        estado: estadoPersistido(resultado.estado),
        quantidadeFinal: quantidadeFinal.toString(),
        unidadeFinal: resultado.unidadeFinal,
        porcoes: produto.porcoesPorEmbalagem?.toString() ?? "1",
        hashEntrada: hash,
        faltantes: resultado.faltantes,
        calculadoEm: new Date(),
      },
    })
    await tx.calculoNutricionalNutriente.deleteMany({ where: { calculoId: salvo.id } })
    if (linhas.length) {
      await tx.calculoNutricionalNutriente.createMany({
        data: linhas.map((linha) => ({
          tenantId,
          calculoId: salvo.id,
          nutrienteId: linha.nutriente?.id as string,
          valorPorPorcao: linha.valor.valor?.toString() ?? null,
          valorPor100: resultado.por100.get(linha.chave)?.valor?.toString() ?? null,
          estado: linha.valor.estado,
          unidade: linha.valor.unidade,
        })),
      })
    }

    const legado = Object.fromEntries(Object.entries(MACROS).map(([chave, campo]) => {
      const valor = resultado.porPorcao.get(chave)
      return [campo, valor?.estado === "DESCONHECIDO" ? null : valor?.valor?.toString() ?? null]
    }))
    await tx.produto.update({ where: { id: produtoId }, data: legado })
    return tx.calculoNutricional.findUniqueOrThrow({ where: { id: salvo.id }, include: { nutrientes: { include: { nutriente: true }, orderBy: { nutriente: { ordem: "asc" } } } } })
  })

  return { ...serializarCalculoNutricional(calculo), quantidadeFinal: quantidadeFinal.toFixed(3), unidadeFinal: resultado.unidadeFinal, porcoes: produto.porcoesPorEmbalagem?.toFixed(3) ?? "1.000" }
}

