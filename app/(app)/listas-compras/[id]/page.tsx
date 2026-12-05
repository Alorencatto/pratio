import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"

import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { TelaDaLista } from "@/components/listas-compras/tela-da-lista"
import { hojeNoFuso } from "@/lib/domain/datas"
import { podeAcessarProducao, podeVerCusto } from "@/lib/domain/permissoes"
import { ErroDeNegocio } from "@/lib/http/erros"
import { obterLista } from "@/lib/services/listas-compras"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Lista de compras" }
export const instant = false

export default function PaginaDaLista({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<EsqueletoDeLista linhas={6} />}>
      <Conteudo params={params} />
    </Suspense>
  )
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarProducao(contexto.papel)) redirect("/hoje")
  const { id } = await params
  const [lista, negocio] = await Promise.all([
    obterLista(contexto.tenantId, contexto.papel, id).catch((erro: unknown) => {
      if (erro instanceof ErroDeNegocio && erro.status === 404) return null
      throw erro
    }),
    obterNegocio(contexto.tenantId),
  ])
  if (!lista) notFound()
  const fuso = negocio?.timezone ?? "America/Sao_Paulo"
  const hojeRecebimento = contexto.modulos.includes("ESTOQUE") && podeVerCusto(contexto.papel) ? hojeNoFuso(fuso) : undefined
  return <TelaDaLista key={lista.id} lista={lista} fuso={fuso} hojeRecebimento={hojeRecebimento} />
}
