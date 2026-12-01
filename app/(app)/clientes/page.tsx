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

export default function PaginaClientes() {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo />
    </Suspense>
  )
}

async function Conteudo() {
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarClientes(c.papel)) redirect("/hoje")
  const pagina = await listarClientes(c.tenantId, esquemaFiltrosClientes.parse({}))
  return (
    <ListaDeClientes
      itensIniciais={pagina.itens}
      proximoCursorInicial={pagina.proximoCursor}
    />
  )
}
