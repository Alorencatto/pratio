import type { Metadata } from "next"
import { Suspense } from "react"
import { redirect } from "next/navigation"

import { ListaDeClientes } from "@/components/clientes/lista-de-clientes"
import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { podeAcessarClientes } from "@/lib/domain/permissoes"
import { esquemaFiltrosClientes } from "@/lib/schemas/cliente"
import { listarClientes } from "@/lib/services/clientes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Clientes" }

type Consulta = Promise<{ busca?: string; ativo?: string; origem?: string }>
export default function PaginaClientes({ searchParams }: { searchParams: Consulta }) {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarClientes(c.papel)) redirect("/hoje")
  const consulta = await searchParams
  const filtros = esquemaFiltrosClientes.safeParse(consulta)
  const pagina = await listarClientes(c.tenantId, filtros.success ? filtros.data : esquemaFiltrosClientes.parse({}))
  return (
    <ListaDeClientes
      itensIniciais={pagina.itens}
      proximoCursorInicial={pagina.proximoCursor}
    />
  )
}
