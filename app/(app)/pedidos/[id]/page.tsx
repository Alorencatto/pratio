import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { EsqueletoDeDetalhe } from "@/components/comuns/esqueleto-de-detalhe"
import { DetalheDoPedido } from "@/components/pedidos/detalhe-do-pedido"
import { hojeNoFuso } from "@/lib/domain/datas"
import { obterNegocio } from "@/lib/services/negocio"
import { obterPedido } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Detalhe do pedido" }
export default function PaginaPedido({ params }: { params: Promise<{ id: string }> }) { return <Suspense fallback={<EsqueletoDeDetalhe />}><Conteudo params={params} /></Suspense> }
async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, c] = await Promise.all([params, exigirContextoDoTenantNaPagina()])
  const [pedido, negocio] = await Promise.all([obterPedido(c.tenantId, id, c.papel), obterNegocio(c.tenantId)])
  if (!pedido) notFound()
  const hoje = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")
  return <DetalheDoPedido pedido={pedido} papel={c.papel} hoje={hoje} />
}
