import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { PainelCompras } from "@/components/compras/painel-compras"
import { EsqueletoDeLista } from "@/components/comuns-v2/esqueleto-de-lista"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { esquemaFiltrosComparativo, esquemaFiltrosLigacoes } from "@/lib/schemas/compras-mercado"
import { listarComparativoDeMercado, listarLigacoesDeMercado } from "@/lib/services/compras-mercado"
import { listarListasDoComparativo } from "@/lib/services/compras-mercado-selecao"
import { garantirFontesDeSalto } from "@/lib/services/plataforma/fontes-mercado"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Compras" }

export default function PaginaDeCompras() {
  return (
    <Suspense fallback={<EsqueletoDeLista />}>
      <Conteudo />
    </Suspense>
  )
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeVerCusto(contexto.papel)) redirect("/hoje")
  await garantirFontesDeSalto()
  const [comparativo, ligacoes, listas] = await Promise.all([
    listarComparativoDeMercado(contexto.tenantId, esquemaFiltrosComparativo.parse({})),
    listarLigacoesDeMercado(contexto.tenantId, esquemaFiltrosLigacoes.parse({})),
    listarListasDoComparativo(contexto.tenantId),
  ])
  return <PainelCompras comparativoInicial={comparativo} ligacoesIniciais={ligacoes} listasIniciais={listas} />
}
