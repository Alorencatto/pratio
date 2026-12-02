import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"

import { MetricasDoProduto } from "@/components/plataforma/metricas-do-produto"
import { PainelDoPiloto } from "@/components/plataforma/painel-do-piloto"
import { TabelaDeNegocios } from "@/components/plataforma/tabela-de-negocios"
import { obterMetricasDoProduto } from "@/lib/services/plataforma/metricas-do-produto"
import { listarNegocios } from "@/lib/services/plataforma/negocios"
import { exigirSuperAdminNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Negócios" }
export const instant = false

export default async function AdminPage() {
  // O layout já exige superAdmin; repetimos aqui porque a autorização real fica junto do dado.
  await exigirSuperAdminNaPagina()
  const [{ linhas, total }, metricas] = await Promise.all([listarNegocios(), obterMetricasDoProduto()])
  return (
    <VStack gap={4}>
      <Heading level={1}>Negócios</Heading>
      <Text color="secondary">
        {total} {total === 1 ? "negócio cadastrado" : "negócios cadastrados"}
        {total > linhas.length ? ` (mostrando os ${linhas.length} mais recentes)` : ""}
      </Text>
      <MetricasDoProduto dados={metricas} />
      <PainelDoPiloto linhas={linhas} />
      <TabelaDeNegocios linhas={linhas} />
    </VStack>
  )
}
