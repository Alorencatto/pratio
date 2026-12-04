import type { Metadata } from "next"
import { Suspense } from "react"
import { FormularioPedido } from "@/components/pedidos/formulario-pedido"
import { Carregando } from "@/components/shell/carregando"
import { esquemaFiltrosProdutos } from "@/lib/schemas/produto"
import { obterCliente } from "@/lib/services/clientes"
import { listarProdutos } from "@/lib/services/produtos"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"
import { daDataDoBanco, hojeNoFuso, paraDataDoBanco, somarDias } from "@/lib/domain/datas"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Novo pedido" }

export default function PaginaNovoPedido({
  searchParams,
}: {
  searchParams: Promise<{ clienteId?: string }>
}) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Promise<{ clienteId?: string }> }) {
  const c = await exigirContextoDoTenantNaPagina()
  const { clienteId } = await searchParams
  const [pagina, tenant, clienteInicial] = await Promise.all([
    listarProdutos(c.tenantId, esquemaFiltrosProdutos.parse({ ativo: "true", limite: 200 }), podeVerCusto(c.papel)),
    prismaDoTenant(c.tenantId).tenant.findUniqueOrThrow({
      where: { id: c.tenantId },
      select: { taxaEntregaPadraoCentavos: true, timezone: true },
    }),
    clienteId ? obterCliente(c.tenantId, clienteId, { exigirAtivo: true }) : Promise.resolve(null),
  ])
  const hoje = hojeNoFuso(tenant.timezone)
  const amanha = somarDias(hoje, 1)
  const cardapio = await prismaDoTenant(c.tenantId).cardapio.findFirst({
    where: { publicado: true, dataFim: { gte: paraDataDoBanco(amanha) } },
    orderBy: { dataInicio: "asc" },
    select: { dataInicio: true },
  })
  const inicio = cardapio ? daDataDoBanco(cardapio.dataInicio) : amanha
  return (
    <FormularioPedido
      dataPadrao={inicio > amanha ? inicio : amanha}
      dataMinima={hoje}
      produtos={pagina.itens}
      taxaPadrao={tenant.taxaEntregaPadraoCentavos}
      clienteInicial={
        clienteInicial
          ? {
              id: clienteInicial.id,
              nome: clienteInicial.nome,
              telefone: clienteInicial.telefone,
              enderecos: clienteInicial.enderecos,
            }
          : undefined
      }
    />
  )
}
