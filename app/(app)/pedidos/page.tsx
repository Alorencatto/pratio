import type { Metadata } from "next"
import { Suspense } from "react"
import { Carregando } from "@/components/shell/carregando"
import { ListaDePedidos } from "@/components/pedidos/lista-de-pedidos"
import { consultaEfetiva } from "@/components/pedidos/periodo-dos-pedidos"
import { hojeNoFuso } from "@/lib/domain/datas"
import { esquemaFiltrosDePedidos } from "@/lib/schemas/pedido"
import { obterNegocio } from "@/lib/services/negocio"
import { listarPedidos } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Pedidos" }
type Consulta = Promise<{ de?: string; ate?: string; status?: string; pagamento?: string; clienteId?: string; busca?: string; cursor?: string; limite?: string; visao?: string; periodo?: string }>

export default function PaginaDePedidos({ searchParams }: { searchParams: Consulta }) {
  return <Suspense fallback={<Carregando />}><Conteudo searchParams={searchParams} /></Suspense>
}

async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const c = await exigirContextoDoTenantNaPagina()
  const consulta = await searchParams
  const negocio = await obterNegocio(c.tenantId)
  const hoje = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")
  const efetivo = consultaEfetiva(consulta, hoje)
  const filtros = esquemaFiltrosDePedidos.safeParse({
    busca: consulta.busca,
    status: consulta.status,
    pagamento: consulta.pagamento,
    clienteId: consulta.clienteId,
    de: efetivo.de,
    ate: efetivo.ate,
    limite: efetivo.limite,
    visao: efetivo.visao,
  })
  const inicial = await listarPedidos(
    c.tenantId,
    filtros.success ? filtros.data : esquemaFiltrosDePedidos.parse({ de: hoje, ate: hoje, limite: efetivo.limite, visao: efetivo.visao }),
    c.papel,
  )
  return <ListaDePedidos inicial={inicial} papel={c.papel} hoje={hoje} />
}
