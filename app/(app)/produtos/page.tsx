import type { Metadata } from "next"
import { Suspense } from "react"
import { ListaDeProdutos } from "@/components/produtos/lista-de-produtos"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosProdutos } from "@/lib/schemas/produto"
import { listarProdutos } from "@/lib/services/produtos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Produtos" }
export default function PaginaDeProdutos() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }
async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  const verCusto = podeVerCusto(contexto.papel)
  const pagina = await listarProdutos(contexto.tenantId, esquemaFiltrosProdutos.parse({}), verCusto)
  return <ListaDeProdutos itens={pagina.itens} podeEditar={podeEditarCatalogo(contexto.papel)} verCusto={verCusto} />
}
