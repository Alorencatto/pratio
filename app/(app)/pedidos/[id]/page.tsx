import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { Carregando } from "@/components/shell/carregando"
import { DetalheDoPedido } from "@/components/pedidos/detalhe-do-pedido"
import { obterPedido } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Detalhe do pedido" }
export default function PaginaPedido({ params }: { params: Promise<{ id: string }> }) { return <Suspense fallback={<Carregando />}><Conteudo params={params} /></Suspense> }
async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, c] = await Promise.all([params, exigirContextoDoTenantNaPagina()])
  const pedido = await obterPedido(c.tenantId, id, c.papel)
  if (!pedido) notFound()
  return <DetalheDoPedido pedido={pedido} papel={c.papel} />
}
