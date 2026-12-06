import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { Carregando } from "@/components/shell/carregando"
import { FormularioCustoIndireto } from "@/components/financeiro/custos-indiretos/formulario-custo-indireto"
import { primeiroDiaDoMes } from "@/lib/domain/fechamento"
import { hojeNoFuso } from "@/lib/domain/datas"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Novo custo indireto" }

export default function PaginaNovoCustoIndireto() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  )
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeVerCusto(contexto.papel) || !contexto.modulos.includes("FINANCEIRO")) redirect("/hoje")
  const tenant = await prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({
    where: { id: contexto.tenantId },
    select: { timezone: true },
  })
  return <FormularioCustoIndireto modo="novo" mesPadrao={primeiroDiaDoMes(hojeNoFuso(tenant.timezone))} />
}
