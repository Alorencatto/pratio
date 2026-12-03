import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound, redirect } from "next/navigation"

import { FormularioFornecedor } from "@/components/fornecedores/formulario-fornecedor"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo } from "@/lib/domain/permissoes"
import { obterFornecedor } from "@/lib/services/fornecedores"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Editar fornecedor" }

export default function PaginaEditarFornecedor({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={params} />
    </Suspense>
  )
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(contexto.papel)) redirect("/fornecedores")
  const fornecedor = await obterFornecedor(contexto.tenantId, id)
  if (!fornecedor) notFound()
  return <FormularioFornecedor inicial={fornecedor} />
}
