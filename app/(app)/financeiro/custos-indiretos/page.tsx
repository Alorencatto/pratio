import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { ListaDeCustosIndiretos } from "@/components/financeiro/custos-indiretos/lista-de-custos-indiretos"
import { primeiroDiaDoMes } from "@/lib/domain/fechamento"
import { hojeNoFuso } from "@/lib/domain/datas"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosCustosIndiretos } from "@/lib/schemas/custo-indireto"
import { listarCustosIndiretos } from "@/lib/services/custos-indiretos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Custos indiretos" }

type Consulta = Promise<{ q?: string; categoria?: string; ativo?: string; cursor?: string; limite?: string }>

export default function PaginaDeCustosIndiretos({ searchParams }: { searchParams: Consulta }) {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeVerCusto(contexto.papel) || !contexto.modulos.includes("FINANCEIRO")) redirect("/hoje")
  const [consulta, tenant] = await Promise.all([
    searchParams,
    prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({
      where: { id: contexto.tenantId },
      select: { timezone: true },
    }),
  ])
  const filtros = esquemaFiltrosCustosIndiretos.safeParse(consulta)
  const referencia = primeiroDiaDoMes(hojeNoFuso(tenant.timezone))
  const lista = await listarCustosIndiretos(
    contexto.tenantId,
    filtros.success ? filtros.data : esquemaFiltrosCustosIndiretos.parse({}),
    referencia,
  )
  return (
    <ListaDeCustosIndiretos
      inicial={lista.itens}
      totalMensalVigenteCentavos={lista.totalMensalVigenteCentavos}
    />
  )
}
