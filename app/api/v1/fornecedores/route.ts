import { NextResponse } from "next/server"
import { z } from "zod"
import { PAPEIS_QUE_EDITAM_CATALOGO } from "@/lib/domain/permissoes"
import { conflito, naoEncontrado } from "@/lib/http/erros"
import { rota } from "@/lib/http/rota"
import { esquemaFiltrosFornecedores, esquemaFornecedor } from "@/lib/schemas/fornecedor"
import { listarFornecedores } from "@/lib/services/fornecedores"
import { exigirContextoDoTenantNaApi } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const GET = rota(async ({ request }) => {
  const { tenantId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const filtros = esquemaFiltrosFornecedores.parse(Object.fromEntries(new URL(request.url).searchParams))
  return NextResponse.json(await listarFornecedores(tenantId, filtros))
})

export const POST = rota(async ({ corpo }) => {
  const { tenantId, userId } = await exigirContextoDoTenantNaApi(PAPEIS_QUE_EDITAM_CATALOGO)
  const { id, ...dados } = esquemaFornecedor.extend({ id: z.string().min(1).optional() }).parse(corpo)
  const db = prismaDoTenant(tenantId)
  try {
    return await db.$transaction(async (tx) => {
      if (id && !await tx.fornecedor.findFirst({ where: { id }, select: { id: true } })) throw naoEncontrado("Fornecedor")
      const fornecedor = id ? await tx.fornecedor.update({ where: { id }, data: dados })
        : await tx.fornecedor.create({ data: { tenantId, ...dados } })
      await tx.auditLog.create({ data: { tenantId, userId, entidade: "Fornecedor", entidadeId: fornecedor.id, acao: id ? "ATUALIZAR" : "CRIAR", depois: dados } })
      return NextResponse.json(fornecedor)
    })
  } catch (erro) {
    if (typeof erro === "object" && erro && "code" in erro && erro.code === "P2002") throw conflito("NOME_EM_USO", "Já existe um fornecedor com esse nome.")
    throw erro
  }
})
