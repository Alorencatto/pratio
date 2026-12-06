import type { Metadata } from "next"
import { Suspense } from "react"
import { ListaDeProdutos } from "@/components/produtos/lista-de-produtos"
import { Carregando } from "@/components/shell/carregando"
import { podeAcessarClientes, podeEditarCatalogo, podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosProdutos } from "@/lib/schemas/produto"
import { obterCliente } from "@/lib/services/clientes"
import { listarProdutos } from "@/lib/services/produtos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Produtos" }
type Consulta = Promise<{ busca?: string; ativo?: string; clienteId?: string; semCliente?: string }>
export default function PaginaDeProdutos({ searchParams }: { searchParams: Consulta }) { return <Suspense fallback={<Carregando />}><Conteudo searchParams={searchParams} /></Suspense> }
async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  const verCusto = podeVerCusto(contexto.papel)
  const consulta = await searchParams
  const filtros = esquemaFiltrosProdutos.safeParse(consulta)
  const [pagina, clienteDoFiltro] = await Promise.all([
    listarProdutos(contexto.tenantId, filtros.success ? filtros.data : esquemaFiltrosProdutos.parse({}), verCusto),
    filtros.success && filtros.data.clienteId
      ? obterCliente(contexto.tenantId, filtros.data.clienteId).then((cliente) => cliente ? { id: cliente.id, nome: cliente.nome } : null)
      : Promise.resolve(null),
  ])
  return <ListaDeProdutos inicial={pagina} podeEditar={podeEditarCatalogo(contexto.papel)} podeFiltrarCliente={podeAcessarClientes(contexto.papel)} verCusto={verCusto} clienteDoFiltro={clienteDoFiltro} />
}
