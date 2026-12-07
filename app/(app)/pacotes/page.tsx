import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { ListaDeModelosPacote } from "@/components/pacotes/lista-de-modelos-pacote"
import { podeOperarPacotes } from "@/lib/domain/permissoes"
import { esquemaFiltrosModelosPacote } from "@/lib/schemas/pacote"
import { listarModelosPacote } from "@/lib/services/pacotes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Pacotes" }

type Consulta = Promise<{ busca?: string; ativos?: string; cursor?: string; limite?: string }>

export default function PaginaDePacotes({ searchParams }: { searchParams: Consulta }) {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeOperarPacotes(contexto.papel)) redirect("/hoje")
  const consulta = await searchParams
  const filtros = esquemaFiltrosModelosPacote.safeParse(consulta)
  const lista = await listarModelosPacote(
    contexto.tenantId,
    filtros.success ? filtros.data : esquemaFiltrosModelosPacote.parse({}),
  )
  return <ListaDeModelosPacote inicial={lista.itens} />
}
