import type { Metadata } from "next"
import { Suspense } from "react"
import { ListaDeReceitas } from "@/components/receitas/lista-de-receitas"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosReceitas } from "@/lib/schemas/receita"
import { listarReceitas } from "@/lib/services/receitas"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Receitas" }
export default function PaginaDeReceitas() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }
async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  return <ListaDeReceitas inicial={await listarReceitas(contexto.tenantId, esquemaFiltrosReceitas.parse({}), podeVerCusto(contexto.papel))} podeEditar={podeEditarCatalogo(contexto.papel)} verCusto={podeVerCusto(contexto.papel)} />
}
