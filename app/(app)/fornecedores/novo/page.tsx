import type { Metadata } from "next"
import { Suspense } from "react"
import { redirect } from "next/navigation"

import { FormularioFornecedor } from "@/components/fornecedores/formulario-fornecedor"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Novo fornecedor" }

export default function PaginaNovoFornecedor() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  )
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeEditarCatalogo(contexto.papel)) redirect("/fornecedores")
  return <FormularioFornecedor />
}
