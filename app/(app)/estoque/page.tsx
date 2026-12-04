import { listarComprasRegistradas } from "@/lib/services/compras-registradas"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { EstoqueDeInsumos } from "@/components/estoque/estoque-de-insumos"
import { Carregando } from "@/components/shell/carregando"
import { hojeNoFuso } from "@/lib/domain/datas"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { podeAcessarEstoque, podeVerCusto } from "@/lib/domain/permissoes"
import { listarEstoqueDeInsumos } from "@/lib/services/estoque-insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Estoque" }

export default function EstoquePage() {
  return <Suspense fallback={<Carregando />}><Conteudo /></Suspense>
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!contexto.modulos.includes("ESTOQUE") || !podeAcessarEstoque(contexto.papel)) redirect("/hoje")
  if (!podeVerCusto(contexto.papel)) return <EstoqueDeInsumos />
  const db = prismaDoTenant(contexto.tenantId)
  const [negocio, fornecedores, insumos, inicial] = await Promise.all([
    db.tenant.findUniqueOrThrow({ where: { id: contexto.tenantId }, select: { timezone: true } }),
    db.fornecedor.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
    listarEstoqueDeInsumos(contexto.tenantId),
    listarComprasRegistradas(contexto.tenantId),
  ])
  return <EstoqueDeInsumos compras={{ hoje: hojeNoFuso(negocio.timezone), fornecedores, inicial, insumos: insumos.itens }} />
}
