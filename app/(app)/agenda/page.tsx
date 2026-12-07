import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { PainelDaAgenda } from "@/components/agenda/painel-da-agenda"
import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { hojeNoFuso } from "@/lib/domain/datas"
import { podeAcessarAgenda } from "@/lib/domain/permissoes"
import { esquemaMesDaAgenda } from "@/lib/schemas/agenda"
import { obterAgendaDoMes } from "@/lib/services/agenda"
import { obterNegocio } from "@/lib/services/negocio"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Agenda" }

type Consulta = Promise<{ mes?: string; categoriaId?: string; produtoId?: string }>

export default function PaginaDaAgenda({ searchParams }: { searchParams: Consulta }) {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarAgenda(contexto.papel)) redirect("/hoje")
  const consulta = await searchParams
  const negocio = await obterNegocio(contexto.tenantId)
  const mesPadrao = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo").slice(0, 7)
  const filtros = esquemaMesDaAgenda.safeParse({ mes: consulta.mes ?? mesPadrao, categoriaId: consulta.categoriaId, produtoId: consulta.produtoId })
  const usados = filtros.success ? filtros.data : esquemaMesDaAgenda.parse({ mes: mesPadrao })
  const [agenda, categorias, produtos] = await Promise.all([
    obterAgendaDoMes(contexto.tenantId, contexto.papel, usados),
    prismaDoTenant(contexto.tenantId).categoria.findMany({ where: { tipo: "PRODUTO" }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
    prismaDoTenant(contexto.tenantId).produto.findMany({ where: { ativo: true }, select: { id: true, nome: true }, orderBy: { nome: "asc" } }),
  ])
  return (
    <PainelDaAgenda
      mes={usados.mes}
      dias={agenda.dias}
      categorias={categorias}
      produtos={produtos}
      categoriaId={usados.categoriaId ?? ""}
      produtoId={usados.produtoId ?? ""}
    />
  )
}
