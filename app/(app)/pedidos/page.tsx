import type { Metadata } from "next"
import { Suspense } from "react"
import { Carregando } from "@/components/shell/carregando"
import { ListaDePedidos } from "@/components/pedidos/lista-de-pedidos"
import { esquemaFiltrosDePedidos } from "@/lib/schemas/pedido"
import { listarPedidos } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Pedidos" }
export default function PaginaDePedidos() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }
async function Conteudo() {
  const c = await exigirContextoDoTenantNaPagina()
  const inicial = await listarPedidos(c.tenantId, esquemaFiltrosDePedidos.parse({ limite: 200 }), c.papel)
  return <ListaDePedidos inicial={inicial} papel={c.papel} />
}
