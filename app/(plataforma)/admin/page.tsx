import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"

import { MetricasDoProduto } from "@/components/plataforma/metricas-do-produto"
import { PainelDeAssinaturaNegocio } from "@/components/plataforma/painel-de-assinatura-negocio"
import { PainelDePlanos } from "@/components/plataforma/painel-de-planos"
import { PainelDoPiloto } from "@/components/plataforma/painel-do-piloto"
import { TabelaDeNegocios } from "@/components/plataforma/tabela-de-negocios"
import { obterMetricasDoProduto } from "@/lib/services/plataforma/metricas-do-produto"
import { listarNegocios } from "@/lib/services/plataforma/negocios"
import { listarPlanosSaas } from "@/lib/services/plataforma/planos"
import { esquemaFiltrosDeNegocios } from "@/lib/schemas/plataforma-assinatura"
import { exigirSuperAdminNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Negócios" }
export const instant = false

type Consulta = Promise<{ busca?: string; status?: string; statusAssinatura?: string; cursor?: string; limite?: string }>

export default async function AdminPage({ searchParams }: { searchParams: Consulta }) {
  // O layout já exige superAdmin; repetimos aqui porque a autorização real fica junto do dado.
  await exigirSuperAdminNaPagina()
  const consulta = await searchParams
  const filtros = esquemaFiltrosDeNegocios.safeParse(consulta)
  const [{ linhas, total, proximoCursor }, metricas, planos] = await Promise.all([
    listarNegocios(filtros.success ? filtros.data : {}),
    obterMetricasDoProduto(),
    listarPlanosSaas(),
  ])
  return (
    <VStack gap={4}>
      <Heading level={1}>Negócios</Heading>
      <Text color="secondary">
        {total} {total === 1 ? "negócio cadastrado" : "negócios cadastrados"}
        {total > linhas.length ? ` (mostrando os ${linhas.length} mais recentes)` : ""}
      </Text>
      <MetricasDoProduto dados={metricas} />
      <PainelDePlanos planos={planos} />
      <PainelDeAssinaturaNegocio linhas={linhas} planos={planos} />
      <PainelDoPiloto linhas={linhas} />
      <TabelaDeNegocios linhas={linhas} proximoCursor={proximoCursor} />
    </VStack>
  )
}
