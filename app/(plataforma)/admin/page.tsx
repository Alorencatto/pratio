import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"

import { PainelMetricasProduto } from "@/components/plataforma/painel-metricas-produto"
import { TabelaDeNegocios } from "@/components/plataforma/tabela-de-negocios"
import { obterMetricasDeProdutoDaPlataforma } from "@/lib/services/plataforma/metricas"
import { listarNegocios } from "@/lib/services/plataforma/negocios"
import { exigirSuperAdminNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Backoffice — Negócios" }
export const instant = false

export default async function AdminPage() {
  // O layout já exige superAdmin; repetimos aqui porque a autorização real fica junto do dado.
  await exigirSuperAdminNaPagina()
  const [{ linhas, total }, metricas] = await Promise.all([
    listarNegocios(),
    obterMetricasDeProdutoDaPlataforma(),
  ])
  return (
    <VStack gap={6}>
      <VStack gap={1}>
        <Heading level={1}>Backoffice da plataforma</Heading>
        <Text color="secondary">
          {total} {total === 1 ? "negócio cadastrado" : "negócios cadastrados"}
          {total > linhas.length ? ` (mostrando os ${linhas.length} mais recentes)` : ""}
        </Text>
      </VStack>
      <PainelMetricasProduto metricas={metricas} />
      <VStack gap={2}>
        <Heading level={2}>Negócios</Heading>
        <TabelaDeNegocios linhas={linhas} />
      </VStack>
    </VStack>
  )
}
