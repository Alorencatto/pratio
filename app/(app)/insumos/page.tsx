import type { Metadata } from "next"
import { Suspense } from "react"

import { ListaDeInsumos } from "@/components/insumos/lista-de-insumos"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosInsumos } from "@/lib/schemas/insumo"
import { listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"
import { listarInsumos } from "@/lib/services/insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Insumos" }

/** RF-101 e RF-104: lista de insumos. Todo membro vê; custo só para quem edita o catálogo (seção 8.4). */
export default function PaginaDeInsumos() {
  return (
    <Suspense fallback={<Carregando />}>
      <ConteudoDeInsumos />
    </Suspense>
  )
}

async function ConteudoDeInsumos() {
  const contexto = await exigirContextoDoTenantNaPagina()
  const verCusto = podeVerCusto(contexto.papel)
  const [pagina, categorias] = await Promise.all([
    listarInsumos(contexto.tenantId, esquemaFiltrosInsumos.parse({}), verCusto),
    listarCategoriasDeInsumo(contexto.tenantId),
  ])
  return (
    <ListaDeInsumos
      inicial={pagina}
      categorias={categorias}
      podeEditar={podeEditarCatalogo(contexto.papel)}
      verCusto={verCusto}
    />
  )
}
