import type { Metadata } from "next"
import { Suspense } from "react"
import { FormularioPedido } from "@/components/pedidos/formulario-pedido"
import { Carregando } from "@/components/shell/carregando"
import { esquemaFiltrosProdutos } from "@/lib/schemas/produto"
import { listarProdutos } from "@/lib/services/produtos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Novo pedido" }
export default function PaginaNovoPedido() { return <Suspense fallback={<Carregando />}><Conteudo /></Suspense> }
async function Conteudo() {
  const c = await exigirContextoDoTenantNaPagina()
  const [pagina, tenant] = await Promise.all([
    listarProdutos(c.tenantId, esquemaFiltrosProdutos.parse({ ativo: "true", limite: 200 }), false),
    prismaDoTenant(c.tenantId).tenant.findUniqueOrThrow({ where: { id: c.tenantId }, select: { taxaEntregaPadraoCentavos: true } }),
  ])
  return <FormularioPedido produtos={pagina.itens} taxaPadrao={tenant.taxaEntregaPadraoCentavos} />
}
