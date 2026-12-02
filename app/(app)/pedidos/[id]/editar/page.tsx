import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"
import { FormularioPedido } from "@/components/pedidos/formulario-pedido"
import { Carregando } from "@/components/shell/carregando"
import { podeEditarItens } from "@/lib/domain/status-pedido"
import { esquemaFiltrosProdutos } from "@/lib/schemas/produto"
import { listarProdutos } from "@/lib/services/produtos"
import { obterPedido } from "@/lib/services/pedidos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
export const metadata: Metadata = { title: "Editar pedido" }
export default function PaginaEditarPedido({ params }: { params: Promise<{ id: string }> }) { return <Suspense fallback={<Carregando />}><Conteudo params={params} /></Suspense> }
async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, c] = await Promise.all([params, exigirContextoDoTenantNaPagina()])
  if (!["DONO", "GERENTE", "ATENDENTE"].includes(c.papel)) redirect(`/pedidos/${id}`)
  const pedido = await obterPedido(c.tenantId, id, c.papel)
  if (!pedido) notFound()
  if (!podeEditarItens(pedido.status)) redirect(`/pedidos/${id}`)
  const [produtos, tenant] = await Promise.all([
    listarProdutos(c.tenantId, esquemaFiltrosProdutos.parse({ ativo: "true", limite: 200 }), podeVerCusto(c.papel)),
    prismaDoTenant(c.tenantId).tenant.findUniqueOrThrow({ where: { id: c.tenantId }, select: { taxaEntregaPadraoCentavos: true } }),
  ])
  const endereco = pedido.enderecoEntrega as { logradouro: string; numero?: string; bairro: string; cidade: string; uf: string } | null
  return <FormularioPedido id={id} produtos={produtos.itens} taxaPadrao={tenant.taxaEntregaPadraoCentavos} inicial={{ cliente: pedido.cliente as { id: string; nome: string; telefone: string }, itens: pedido.itens.map((i) => ({ produtoId: i.produtoId, quantidade: i.quantidade, observacao: i.observacao ?? undefined })), tipoEntrega: pedido.tipoEntrega, dataEntrega: pedido.dataEntrega, taxaEntregaCentavos: pedido.taxaEntregaCentavos, descontoCentavos: pedido.descontoCentavos, descontoMotivo: pedido.descontoMotivo, observacoes: pedido.observacoes, enderecoEntrega: endereco }} />
}
