import type { Metadata } from "next"
import { Suspense } from "react"
import { redirect } from "next/navigation"

import { ListaDeFornecedores } from "@/components/fornecedores/lista-de-fornecedores"
import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { podeEditarCatalogo } from "@/lib/domain/permissoes"
import { esquemaFiltrosFornecedores } from "@/lib/schemas/fornecedor"
import { listarFornecedores } from "@/lib/services/fornecedores"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Fornecedores" }

type Consulta = Promise<{ busca?: string; ativo?: string; cursor?: string; limite?: string }>

export default function PaginaDeFornecedores({ searchParams }: { searchParams: Consulta }) {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(contexto.papel)) redirect("/hoje")
  const consulta = await searchParams
  const filtros = esquemaFiltrosFornecedores.safeParse(consulta)
  const fornecedores = await listarFornecedores(contexto.tenantId, filtros.success ? filtros.data : esquemaFiltrosFornecedores.parse({}))
  return <ListaDeFornecedores inicial={fornecedores} />
}
