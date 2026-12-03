import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { ListaDeCardapios } from "@/components/cardapios/lista-de-cardapios"
import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { env } from "@/lib/config/env"
import { daDataDoBanco, hojeNoFuso } from "@/lib/domain/datas"
import { listarCardapios } from "@/lib/services/cardapios"
import { esquemaFiltrosCardapios } from "@/lib/schemas/cardapio"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Cardápios" }

type Consulta = Promise<{ busca?: string; publicado?: string; cursor?: string; limite?: string }>

export default function PaginaCardapios({ searchParams }: { searchParams: Consulta }) {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo searchParams={searchParams} />
    </Suspense>
  )
}

async function Conteudo({ searchParams }: { searchParams: Consulta }) {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!["DONO", "GERENTE"].includes(contexto.papel)) redirect("/pedidos")
  const consulta = await searchParams
  const filtros = esquemaFiltrosCardapios.safeParse(consulta)
  const [pagina, negocio] = await Promise.all([
    listarCardapios(contexto.tenantId, filtros.success ? filtros.data : esquemaFiltrosCardapios.parse({})),
    obterNegocio(contexto.tenantId),
  ])
  const hoje = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")
  const linhas = pagina.itens.map((menu) => ({
    id: menu.id,
    titulo: menu.titulo,
    tipo: menu.tipo,
    dataInicio: daDataDoBanco(menu.dataInicio),
    dataFim: daDataDoBanco(menu.dataFim),
    publicado: menu.publicado,
    totalItens: menu._count.itens,
    totalPedidos: menu._count.pedidos,
  }))
  return (
    <ListaDeCardapios
      cardapios={linhas}
      proximoCursor={pagina.proximoCursor}
      slug={negocio?.slug ?? ""}
      urlBase={env().APP_URL}
      hoje={hoje}
    />
  )
}
