import type { Metadata } from "next"
import { Suspense } from "react"

import { ListaDeInsumos } from "@/components/insumos/lista-de-insumos"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosInsumos } from "@/lib/schemas/insumo"
import { listarCategoriasDeInsumo } from "@/lib/services/categorias-de-insumo"
import { existeDeclaracaoDeAlergenicos } from "@/lib/services/alergenicos"
import { listarInsumos } from "@/lib/services/insumos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Insumos" }

/** RF-101 e RF-104: lista de insumos. Todo membro vê; custo só para quem edita o catálogo (seção 8.4). */
type Consulta = Promise<{ busca?: string; categoriaId?: string; tipo?: string; ativo?: string }>
export default function PaginaDeInsumos({ searchParams }: { searchParams: Consulta }) {
  return (
    <Suspense fallback={<Carregando />}>
      <ConteudoDeInsumos searchParams={searchParams} />
    </Suspense>
  )
}

async function ConteudoDeInsumos({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  const verCusto = podeVerCusto(contexto.papel)
  const consulta = await searchParams
  const filtros = esquemaFiltrosInsumos.safeParse(consulta)
  const [pagina, categorias, existeDeclaracao] = await Promise.all([
    listarInsumos(contexto.tenantId, filtros.success ? filtros.data : esquemaFiltrosInsumos.parse({}), verCusto),
    listarCategoriasDeInsumo(contexto.tenantId),
    contexto.modulos.includes("NUTRICAO") ? existeDeclaracaoDeAlergenicos(contexto.tenantId) : Promise.resolve(true),
  ])
  return (
    <ListaDeInsumos
      inicial={pagina}
      categorias={categorias}
      podeEditar={podeEditarCatalogo(contexto.papel)}
      verCusto={verCusto}
      permiteNutricao={contexto.modulos.includes("NUTRICAO")}
      existeDeclaracaoDeAlergenicos={existeDeclaracao}
    />
  )
}
