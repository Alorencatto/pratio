import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound, redirect } from "next/navigation"

import { FormularioCliente } from "@/components/clientes/formulario-cliente"
import { Carregando } from "@/components/shell/carregando"
import { podeAcessarClientes } from "@/lib/domain/permissoes"
import { obterCliente } from "@/lib/services/clientes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Editar cliente" }

export default function PaginaEditarCliente({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={params} />
    </Suspense>
  )
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarClientes(c.papel)) redirect("/hoje")
  const cliente = await obterCliente(c.tenantId, id)
  if (!cliente) notFound()
  return <FormularioCliente inicial={cliente} />
}
