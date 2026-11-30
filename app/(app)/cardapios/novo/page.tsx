import { Suspense } from "react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { FormularioCardapio } from "@/components/cardapios/formulario-cardapio"
import { Carregando } from "@/components/shell/carregando"
import { hojeNoFuso } from "@/lib/domain/datas"
import { listarProdutosParaCardapio } from "@/lib/services/cardapios"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Novo cardápio" }
export default function PaginaNovoCardapio() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!["DONO", "GERENTE"].includes(contexto.papel)) redirect("/cardapios")
  const [produtos, negocio] = await Promise.all([
    listarProdutosParaCardapio(contexto.tenantId),
    prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({ where: { id: contexto.tenantId }, select: { timezone: true } }),
  ])
  return <FormularioCardapio produtos={produtos} timezone={negocio.timezone} hoje={hojeNoFuso(negocio.timezone)} />
}
