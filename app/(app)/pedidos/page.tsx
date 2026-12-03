import type { Metadata } from "next"
import { Suspense } from "react"
import { Carregando } from "@/components/shell/carregando"
import { ListaDePedidos } from "@/components/pedidos/lista-de-pedidos"
import { hojeNoFuso } from "@/lib/domain/datas"
import { esquemaFiltrosDePedidos } from "@/lib/schemas/pedido"
import { obterNegocio } from "@/lib/services/negocio"
import { listarPedidos } from "@/lib/services/pedidos"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Pedidos" }
type Consulta = Promise<{ de?: string; ate?: string; status?: string; pagamento?: string; clienteId?: string; busca?: string; cursor?: string; limite?: string; visao?: string }>
export default function PaginaDePedidos({ searchParams }: { searchParams: Consulta }) { return <Suspense fallback={<Carregando />}><Conteudo searchParams={searchParams} /></Suspense> }
async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const c = await exigirContextoDoTenantNaPagina()
  const consulta = await searchParams
  const filtros = esquemaFiltrosDePedidos.safeParse(consulta)
  const [inicial, negocio] = await Promise.all([
    listarPedidos(c.tenantId, filtros.success ? filtros.data : esquemaFiltrosDePedidos.parse({ limite: 50 }), c.papel),
    obterNegocio(c.tenantId),
  ])
  const hoje = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")
  return <ListaDePedidos inicial={inicial} papel={c.papel} hoje={hoje} />
}
