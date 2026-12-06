import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"

import { Carregando } from "@/components/shell/carregando"
import { FormularioCustoIndireto } from "@/components/financeiro/custos-indiretos/formulario-custo-indireto"
import { primeiroDiaDoMes } from "@/lib/domain/fechamento"
import { hojeNoFuso } from "@/lib/domain/datas"
import { podeVerCusto } from "@/lib/domain/permissoes"
import type { CATEGORIAS_CUSTO_INDIRETO } from "@/lib/schemas/custo-indireto"
import { listarHistoricoDoCusto, obterCustoIndireto } from "@/lib/services/custos-indiretos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Editar custo indireto" }

type Params = Promise<{ id: string }>

export default function PaginaEditarCustoIndireto({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={params} />
    </Suspense>
  )
}

async function Conteudo({ params }: { params: Params }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeVerCusto(contexto.papel) || !contexto.modulos.includes("FINANCEIRO")) redirect("/hoje")
  const { id } = await params
  const tenant = await prismaDoTenant(contexto.tenantId).tenant.findUniqueOrThrow({
    where: { id: contexto.tenantId },
    select: { timezone: true },
  })
  const referencia = primeiroDiaDoMes(hojeNoFuso(tenant.timezone))
  let custo
  try {
    custo = await obterCustoIndireto(contexto.tenantId, id, referencia)
  } catch {
    notFound()
  }
  const historico = await listarHistoricoDoCusto(contexto.tenantId, id)
  return (
    <FormularioCustoIndireto
      modo="editar"
      mesPadrao={referencia}
      inicial={{
        id: custo.id,
        nome: custo.nome,
        categoria: custo.categoria as (typeof CATEGORIAS_CUSTO_INDIRETO)[number],
        ativo: custo.ativo,
        valorMensalCentavos: custo.valorMensalCentavos,
        vigenteDesde: custo.vigenteDesde,
      }}
      historico={historico}
    />
  )
}
