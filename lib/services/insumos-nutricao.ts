import type { Prisma } from "@/lib/generated/prisma/client"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import type { DadosSobrescritaNutricional } from "@/lib/schemas/nutricao"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { garantirCatalogoNutricional } from "@/lib/services/plataforma/catalogo-nutricional"
import { marcarCalculosNutricionaisDesatualizadosPorInsumos, recalcularDependentesDoInsumo } from "@/lib/services/nutricao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export interface LinhaNutricionalDoInsumo {
  nutrienteId: string
  chave: string
  nome: string
  grupo: string
  unidade: "KCAL" | "G" | "MG" | "UG"
  valor: string | null
  estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"
  origem: "REFERENCIA" | "OVERRIDE" | "LEGADO" | "AUSENTE"
  overrideEm: string | null
  overrideAutor: string | null
}

export async function obterCadastroNutricional(tenantId: string, insumoId: string) {
  await garantirCatalogoNutricional()
  const db = prismaDoTenant(tenantId)
  const insumo = await db.insumo.findFirst({
    where: { id: insumoId },
    select: {
      id: true,
      unidadeBase: true,
      alimentoReferencia: { select: { id: true, nome: true, fonte: true } },
      nutrientes: { select: { nutrienteId: true, valor: true, estado: true, unidade: true, origem: true } },
    },
  })
  if (!insumo) throw naoEncontrado("Insumo")
  const [catalogo, referencia, auditorias] = await Promise.all([
    db.nutriente.findMany({ orderBy: { ordem: "asc" } }),
    insumo.alimentoReferencia
      ? db.alimentoReferenciaNutriente.findMany({
          where: { alimentoReferenciaId: insumo.alimentoReferencia.id },
          select: { nutrienteId: true, valor: true, estado: true, unidade: true },
        })
      : Promise.resolve([]),
    db.auditLog.findMany({
      where: { entidade: "Insumo", entidadeId: insumoId, acao: "SOBRESCREVER_NUTRIENTES" },
      orderBy: { createdAt: "desc" },
      select: { userId: true, createdAt: true, depois: true },
    }),
  ])
  const autores = await db.membership.findMany({
    where: { userId: { in: auditorias.flatMap((item) => item.userId ? [item.userId] : []) } },
    select: { userId: true, user: { select: { nome: true } } },
  })
  const nomePorUsuario = new Map(autores.map((item) => [item.userId, item.user.nome]))
  const overridePorNutriente = new Map(insumo.nutrientes.map((item) => [item.nutrienteId, item]))
  const referenciaPorNutriente = new Map(referencia.map((item) => [item.nutrienteId, item]))
  const auditoriaPorNutriente = new Map<string, { em: string; autor: string | null }>()
  for (const auditoria of [...auditorias].reverse()) {
    const linhas = Array.isArray(auditoria.depois) ? auditoria.depois : []
    for (const linha of linhas) {
      if (!linha || typeof linha !== "object" || !("nutrienteId" in linha) || typeof linha.nutrienteId !== "string") continue
      auditoriaPorNutriente.set(linha.nutrienteId, {
        em: auditoria.createdAt.toISOString(),
        autor: auditoria.userId ? nomePorUsuario.get(auditoria.userId) ?? null : null,
      })
    }
  }
  const nutrientes: LinhaNutricionalDoInsumo[] = catalogo.map((item) => {
    const override = overridePorNutriente.get(item.id)
    const base = referenciaPorNutriente.get(item.id)
    const escolhido = override ?? base
    const auditoria = override?.origem === "OVERRIDE" ? auditoriaPorNutriente.get(item.id) : undefined
    return {
      nutrienteId: item.id,
      chave: item.chave,
      nome: item.nome,
      grupo: item.grupo ?? "Outros",
      unidade: (override?.unidade ?? base?.unidade ?? item.unidade) as LinhaNutricionalDoInsumo["unidade"],
      valor: escolhido?.valor?.toFixed(3) ?? null,
      estado: escolhido?.estado ?? "DESCONHECIDO",
      origem: override?.origem ?? (base ? "REFERENCIA" : "AUSENTE"),
      overrideEm: auditoria?.em ?? null,
      overrideAutor: auditoria?.autor ?? null,
    }
  })
  return {
    referencia: insumo.alimentoReferencia,
    unidadeBase: insumo.unidadeBase,
    conhecidos: nutrientes.filter((item) => item.estado !== "DESCONHECIDO").length,
    total: nutrientes.length,
    nutrientes,
  }
}

export async function sobrescreverNutrientesDoInsumo(
  tenantId: string,
  userId: string,
  insumoId: string,
  dados: DadosSobrescritaNutricional,
) {
  const db = prismaDoTenant(tenantId)
  const insumo = await db.insumo.findFirst({ where: { id: insumoId }, select: { id: true } })
  if (!insumo) throw naoEncontrado("Insumo")

  const ids = dados.nutrientes.map((item) => item.nutrienteId)
  if (new Set(ids).size !== ids.length) throw conflito("NUTRIENTE_DUPLICADO", "O mesmo nutriente aparece mais de uma vez.")
  const catalogo = await db.nutriente.findMany({ where: { id: { in: ids } }, select: { id: true, unidade: true } })
  const porId = new Map(catalogo.map((item) => [item.id, item]))
  if (catalogo.length !== ids.length) throw naoEncontrado("Nutriente")

  for (const item of dados.nutrientes) {
    if (porId.get(item.nutrienteId)?.unidade !== item.unidade) {
      throw conflito("UNIDADE_NUTRIENTE_INCOMPATIVEL", "A unidade informada não corresponde ao catálogo nutricional.")
    }
  }

  const antes = await db.insumoNutriente.findMany({
    where: { insumoId, nutrienteId: { in: ids } },
    select: { nutrienteId: true, valor: true, estado: true, unidade: true, origem: true },
  })

  await db.$transaction(async (tx) => {
    for (const item of dados.nutrientes) {
      await tx.insumoNutriente.upsert({
        where: { tenantId_insumoId_nutrienteId: { tenantId, insumoId, nutrienteId: item.nutrienteId } },
        update: { valor: item.valor, estado: item.estado, unidade: item.unidade, origem: "OVERRIDE", observacao: item.observacao },
        create: {
          tenantId,
          insumoId,
          nutrienteId: item.nutrienteId,
          valor: item.valor,
          estado: item.estado,
          unidade: item.unidade,
          origem: "OVERRIDE",
          observacao: item.observacao,
        },
      })
    }
    await marcarCalculosNutricionaisDesatualizadosPorInsumos(tx as unknown as Prisma.TransactionClient, tenantId, [insumoId])
  })
  await recalcularDependentesDoInsumo(tenantId, [insumoId])

  await registrarAuditoria({
    tenantId,
    userId,
    entidade: "Insumo",
    entidadeId: insumoId,
    acao: "SOBRESCREVER_NUTRIENTES",
    antes: antes.map((item) => ({
      ...item,
      valor: item.valor?.toFixed(6) ?? null,
    })) as unknown as Prisma.InputJsonValue,
    depois: dados.nutrientes as unknown as Prisma.InputJsonValue,
  })

  return db.insumoNutriente.findMany({ where: { insumoId, nutrienteId: { in: ids } } })
}
