import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { Carregando } from "@/components/shell/carregando"
import { PainelFinanceiro } from "@/components/financeiro/painel-financeiro"
import { hojeNoFuso, type ISODateString } from "@/lib/domain/datas"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaPeriodoFinanceiro } from "@/lib/schemas/financeiro"
import { calcularCmv } from "@/lib/services/cmv"
import { obterComprasVsFichas } from "@/lib/services/compras-vs-fichas"
import { obterFechamentoFinanceiro, obterPainelFinanceiro } from "@/lib/services/financeiro"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Financeiro" }

type Consulta = Promise<{ de?: string | string[]; ate?: string | string[] }>

export default function PaginaFinanceira({ searchParams }: { searchParams: Consulta }) {
  return <Suspense fallback={<Carregando />}><Conteudo searchParams={searchParams} /></Suspense>
}

async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeVerCusto(contexto.papel) || !contexto.modulos.includes("FINANCEIRO")) redirect("/hoje")
  const [consulta, tenant] = await Promise.all([
    searchParams,
    prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({ where: { id: contexto.tenantId }, select: { timezone: true } }),
  ])
  const hoje = hojeNoFuso(tenant.timezone)
  const periodo = esquemaPeriodoFinanceiro.safeParse({
    de: consulta.de ?? `${hoje.slice(0, 7)}-01`, ate: consulta.ate ?? hoje,
  })
  if (!periodo.success) {
    return <VStack gap={4}>
      <Banner title="Período inválido" description={periodo.error.issues[0]?.message} status="error" collapsible={false} />
      <Button label="Voltar ao mês atual" href="/financeiro" variant="secondary" />
    </VStack>
  }
  const [{ resumo, margens }, fechamento, cmv, comprasVsFichas] = await Promise.all([
    obterPainelFinanceiro(contexto.tenantId, periodo.data),
    obterFechamentoFinanceiro(contexto.tenantId, periodo.data),
    calcularCmv(contexto.tenantId, periodo.data),
    obterComprasVsFichas(contexto.tenantId, periodo.data),
  ])
  return (
    <PainelFinanceiro
      key={`${periodo.data.de}/${periodo.data.ate}`}
      resumo={resumo}
      margens={margens}
      fechamento={fechamento}
      cmv={cmv}
      comprasVsFichas={comprasVsFichas}
      hoje={hoje as ISODateString}
    />
  )
}
