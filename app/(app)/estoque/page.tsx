import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { EstoqueDeInsumos } from "@/components/estoque/estoque-de-insumos"
import { Carregando } from "@/components/shell/carregando"
import { hojeNoFuso } from "@/lib/domain/datas"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { podeAcessarEstoque, podeVerCusto } from "@/lib/domain/permissoes"
import { listarEstoqueDeProdutos } from "@/lib/services/estoque-produtos"
import { listarEstoqueDeInsumos } from "@/lib/services/estoque-insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Estoque" }

export default function EstoquePage() {
  return <Suspense fallback={<Carregando />}><Conteudo /></Suspense>
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!contexto.modulos.includes("ESTOQUE") || !podeAcessarEstoque(contexto.papel)) redirect("/hoje")
  const db = prismaDoTenant(contexto.tenantId)
  const [inicial, produtos] = await Promise.all([listarEstoqueDeInsumos(contexto.tenantId), listarEstoqueDeProdutos(contexto.tenantId)])
  if (!podeVerCusto(contexto.papel)) return <EstoqueDeInsumos inicial={inicial} produtos={produtos} />
  const [negocio, fornecedores] = await Promise.all([
    db.tenant.findUniqueOrThrow({ where: { id: contexto.tenantId }, select: { timezone: true } }),
    db.fornecedor.findMany({ where: { ativo: true }, orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ])
  return <EstoqueDeInsumos inicial={inicial} produtos={produtos} compras={{ hoje: hojeNoFuso(negocio.timezone), fornecedores }} />
}
