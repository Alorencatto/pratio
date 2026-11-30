import { Prisma } from "@/lib/generated/prisma/client"
import { conflito } from "@/lib/http/erros"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

/** Categorias de insumo (RF-104), em ordem alfabética. */
export async function listarCategoriasDeInsumo(tenantId: string) {
  return prismaDoTenant(tenantId).categoria.findMany({
    where: { tipo: "INSUMO" },
    select: { id: true, nome: true },
    orderBy: [{ ordem: "asc" }, { nome: "asc" }],
  })
}

export async function criarCategoriaDeInsumo(tenantId: string, nome: string) {
  const db = prismaDoTenant(tenantId)
  try {
    return await db.categoria.create({ data: { tenantId, tipo: "INSUMO", nome }, select: { id: true, nome: true } })
  } catch (erro) {
    // A unicidade (tenant, tipo, nome) no banco tem a palavra final.
    if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") {
      throw conflito("CATEGORIA_EXISTENTE", "Já existe uma categoria com esse nome.")
    }
    throw erro
  }
}
