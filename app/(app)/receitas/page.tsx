import type { Metadata } from "next"
import { Suspense } from "react"
import { ListaDeReceitas } from "@/components/receitas/lista-de-receitas"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosReceitas } from "@/lib/schemas/receita"
import { listarReceitas } from "@/lib/services/receitas"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Receitas" }
type Consulta = Promise<{ busca?: string; ativo?: string }>
export default function PaginaDeReceitas({ searchParams }: { searchParams: Consulta }) { return <Suspense fallback={<Carregando />}><Conteudo searchParams={searchParams} /></Suspense> }
async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  const consulta = await searchParams
  const filtros = esquemaFiltrosReceitas.safeParse(consulta)
  return <ListaDeReceitas inicial={await listarReceitas(contexto.tenantId, filtros.success ? filtros.data : esquemaFiltrosReceitas.parse({}), podeVerCusto(contexto.papel))} podeEditar={podeEditarCatalogo(contexto.papel)} verCusto={podeVerCusto(contexto.papel)} />
}
