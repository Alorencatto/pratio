import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { ListaDeCardapios } from "@/components/cardapios/lista-de-cardapios"
import { EsqueletoDeLista } from "@/components/comuns/esqueleto-de-lista"
import { env } from "@/lib/config/env"
import { daDataDoBanco, hojeNoFuso } from "@/lib/domain/datas"
import { listarCardapios } from "@/lib/services/cardapios"
import { obterNegocio } from "@/lib/services/negocio"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Cardápios" }

export default function PaginaCardapios() {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo />
    </Suspense>
  )
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!["DONO", "GERENTE"].includes(contexto.papel)) redirect("/pedidos")
  const [cardapios, negocio] = await Promise.all([
    listarCardapios(contexto.tenantId),
    obterNegocio(contexto.tenantId),
  ])
  const hoje = hojeNoFuso(negocio?.timezone ?? "America/Sao_Paulo")
  const linhas = cardapios.map((menu) => ({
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
      slug={negocio?.slug ?? ""}
      urlBase={env().APP_URL}
      hoje={hoje}
    />
  )
}
