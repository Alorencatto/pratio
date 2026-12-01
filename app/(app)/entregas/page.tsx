import type { Metadata } from "next"
import { Suspense } from "react"
import { redirect } from "next/navigation"

import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { AgendaDeEntregas } from "@/components/entregas/agenda-de-entregas"
import { ehDataValida, hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { podeAcessarEntregas } from "@/lib/domain/permissoes"
import { listarEntregasDoDia } from "@/lib/services/entregas"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Entregas do dia" }

export default function PaginaEntregas({
  searchParams,
}: {
  searchParams: Promise<{ data?: string }>
}) {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Promise<{ data?: string }> }) {
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarEntregas(c.papel)) redirect("/hoje")

  const parametros = await searchParams
  const tenant = await prismaDoTenant(c.tenantId).tenant.findUniqueOrThrow({
    where: { id: c.tenantId },
    select: { timezone: true },
  })
  const hoje = hojeNoFuso(tenant.timezone)
  const data =
    parametros.data && ehDataValida(parametros.data)
      ? (parametros.data as ISODateString)
      : hoje

  const inicial = await listarEntregasDoDia(c.tenantId, c.papel, data)
  return <AgendaDeEntregas inicial={inicial} hoje={hoje} papel={c.papel} />
}
