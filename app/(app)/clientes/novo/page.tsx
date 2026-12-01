import type { Metadata } from "next"
import { Suspense } from "react"
import { redirect } from "next/navigation"

import { FormularioCliente } from "@/components/clientes/formulario-cliente"
import { Carregando } from "@/components/shell/carregando"
import { podeAcessarClientes } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Novo cliente" }

export default function PaginaNovoCliente() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  )
}

async function Conteudo() {
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarClientes(c.papel)) redirect("/hoje")
  return <FormularioCliente />
}
