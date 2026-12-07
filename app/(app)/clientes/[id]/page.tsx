import type { Metadata } from "next"
import { Suspense } from "react"
import { notFound, redirect } from "next/navigation"

import { DetalheDoCliente } from "@/components/clientes/detalhe-do-cliente"
import { Carregando } from "@/components/shell/carregando"
import { hojeNoFuso } from "@/lib/domain/datas"
import { podeAcessarClientes, podeOperarPacotes } from "@/lib/domain/permissoes"
import { esquemaFiltrosPedidosCliente } from "@/lib/schemas/cliente"
import { listarPedidosDoCliente, obterCliente } from "@/lib/services/clientes"
import { listarModelosPacote, listarPacotesDoCliente } from "@/lib/services/pacotes"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"
import { prismaDoTenant } from "@/lib/tenant/prisma-tenant"

export const metadata: Metadata = { title: "Detalhes do cliente" }

export default function PaginaDetalheCliente({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={params} />
    </Suspense>
  )
}

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const c = await exigirContextoDoTenantNaPagina()
  if (!podeAcessarClientes(c.papel)) redirect("/hoje")

  const [cliente, historico, tenant] = await Promise.all([
    obterCliente(c.tenantId, id),
    listarPedidosDoCliente(c.tenantId, id, esquemaFiltrosPedidosCliente.parse({})).catch(() => null),
    prismaDoTenant(c.tenantId).tenant.findUniqueOrThrow({
      where: { id: c.tenantId },
      select: { timezone: true },
    }),
  ])

  if (!cliente || !historico) notFound()

  const timezone = tenant.timezone
  const podePacotes = podeOperarPacotes(c.papel)
  const [pacotes, modelos] = podePacotes
    ? await Promise.all([
        listarPacotesDoCliente(c.tenantId, id, timezone, { status: "todos", limite: 20 }),
        listarModelosPacote(c.tenantId, { ativos: "true", limite: 50 }),
      ])
    : [null, null]

  return (
    <DetalheDoCliente
      podeAnonimizar={!c.suporte && (c.papel === "DONO" || c.papel === "GERENTE")}
      clienteInicial={cliente}
      pedidosIniciais={historico.itens}
      proximoCursorInicial={historico.proximoCursor}
      hoje={hojeNoFuso(timezone)}
      pacotesIniciais={pacotes?.itens}
      modelosPacote={modelos?.itens.map((m) => ({
        id: m.id,
        nome: m.nome,
        precoCentavos: m.precoCentavos,
        quantidadeUnidades: m.quantidadeUnidades,
      }))}
    />
  )
}
