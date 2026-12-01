import { NextResponse } from "next/server"
import { z } from "zod"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

const medida = z.string().regex(/^\d{1,9}(\.\d{1,3})?$/).refine((v) => Number(v) > 0).nullable()

export const PUT = rota<{ id: string }>(async ({ corpo, params }) => {
  const { tenantId, userId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const { unidadeBase, ...dados } = z.object({
    unidadeBase: z.enum(["G", "ML", "UN"]), fornecedorPadraoId: z.string().min(1).nullable(),
    xicaraNaBase: medida, colherNaBase: medida,
  }).parse(corpo)
  return prismaDoTenant(tenantId).$transaction(async (tx) => {
    if (dados.fornecedorPadraoId && !await tx.fornecedor.findFirst({ where: { id: dados.fornecedorPadraoId, ativo: true } })) throw naoEncontrado("Fornecedor ativo")
    const atualizado = await tx.insumo.updateMany({ where: { id: params.id, unidadeBase }, data: dados })
    if (!atualizado.count) throw conflito("INSUMO_DESATUALIZADO", "O insumo não está disponível. Atualize a página.")
    await tx.auditLog.create({ data: { tenantId, userId, entidade: "Insumo", entidadeId: params.id, acao: "CONFIGURAR_CONVERSOES", depois: dados } })
    return NextResponse.json({ ok: true })
  })
})
