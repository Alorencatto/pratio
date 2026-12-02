import type { Prisma } from "@/lib/generated/prisma/client"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import type { DadosSobrescritaNutricional } from "@/lib/schemas/nutricao"
import { registrarAuditoria } from "@/lib/services/auditoria"
import { marcarCalculosNutricionaisDesatualizadosPorInsumos } from "@/lib/services/nutricao"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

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
