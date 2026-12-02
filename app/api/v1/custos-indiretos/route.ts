import { NextResponse } from "next/server"
import { z } from "zod"
import { naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import type { Prisma } from "@/lib/generated/prisma/client"
import { recalcularCascata } from "@/lib/services/cascata"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const POST = rota(async ({ corpo }) => {
  const { tenantId, userId } = await exigirContextoDoTenantNaApi(["DONO"])
  const { id, ...dados } = z.object({
    id: z.string().min(1).optional(), nome: z.string().trim().min(2).max(100),
    tipo: z.enum(["FIXO", "MAO_DE_OBRA", "ENERGIA_GAS", "OUTRO"]),
    valorMensalCentavos: z.number().int().min(1).max(100_000_000), ativo: z.boolean(),
  }).parse(corpo)
  return prismaDoTenant(tenantId).$transaction(async (tx) => {
    if (id && !await tx.custoIndireto.findFirst({ where: { id }, select: { id: true } })) throw naoEncontrado("Custo indireto")
    const custo = id ? await tx.custoIndireto.update({ where: { id }, data: dados })
      : await tx.custoIndireto.create({ data: { tenantId, ...dados } })
    await recalcularCascata(tx as unknown as Prisma.TransactionClient, tenantId, [], true)
    await tx.auditLog.create({ data: { tenantId, userId, entidade: "CustoIndireto", entidadeId: custo.id, acao: id ? "ATUALIZAR" : "CRIAR", depois: dados } })
    return NextResponse.json(custo)
  }, { timeout: 30_000, isolationLevel: "Serializable" })
})
