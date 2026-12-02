import { Banner } from "@astryxdesign/core/Banner"
import { Card } from "@astryxdesign/core/Card"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Suspense } from "react"

import { Carregando } from "@/components/shell/carregando"
import { ControlesDaAssinatura } from "@/components/assinatura/controles-da-assinatura"
import { podeVerCusto } from "@/lib/domain/permissoes"
import { obterAssinaturaSaas } from "@/lib/services/assinatura-saas"
import { exigirContextoDoTenantNaPagina } from "@/lib/tenant/guards"

export const metadata: Metadata = { title: "Assinatura" }

const STATUS = {
  TRIAL: "Período de teste", CORTESIA: "Cortesia", ATIVA: "Ativa",
  INADIMPLENTE: "Pagamento pendente", CANCELADA: "Cancelada",
}

export default function PaginaAssinatura() {
  return <Suspense fallback={<Carregando />}><Conteudo /></Suspense>
}

async function Conteudo() {
  const contexto = await exigirContextoDoTenantNaPagina()
  if (!podeVerCusto(contexto.papel)) redirect("/hoje")
  const { assinatura, trialAteEm, uso, timezone } = await obterAssinaturaSaas(contexto.tenantId)
  const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: timezone })

  return <VStack gap={4}>
    <Heading level={1}>Assinatura</Heading>
    {assinatura ? <Card><VStack gap={2}>
      <Heading level={2}>{assinatura.status === "TRIAL" ? "Teste dos recursos Pro" : assinatura.plano.nome}</Heading>
      <Text>{STATUS[assinatura.status]}</Text>
      {trialAteEm ? <Text>Seu teste termina em {data.format(trialAteEm)}. Depois, o negócio passa para o plano Grátis e seus dados continuam disponíveis.</Text> : null}
      {assinatura.proximaCobrancaEm ? <Text>Próxima cobrança em {data.format(assinatura.proximaCobrancaEm)}.</Text> : null}
      <ControlesDaAssinatura status={assinatura.status} codigoPlano={assinatura.plano.codigo} podeEditar={contexto.papel === "DONO"} />
    </VStack></Card> : <Text>Este negócio ainda não tem uma assinatura cadastrada.</Text>}
    {uso ? <VStack gap={2}>
      <Heading level={2}>Uso do plano</Heading>
      {([
        ["Pedidos neste mês", uso.pedidos],
        ["Produtos ativos", uso.produtos],
        ["Membros ativos e convites pendentes", uso.membros],
      ] as const).map(([nome, limite]) => (
        <VStack key={nome} gap={1}>
          <Text>{nome} · {limite.usado}{limite.limite === null ? " (ilimitado)" : ` de ${limite.limite}`}</Text>
          {limite.estado === "AVISO" ? <Banner status="warning" title={`${nome}: perto do limite do plano`} collapsible={false} /> : null}
          {limite.estado === "ATINGIDO" ? <Banner status="warning" title={`${nome}: limite atingido`} collapsible={false} /> : null}
        </VStack>
      ))}
    </VStack> : null}
  </VStack>
}
