import type { Metadata } from "next"
import { Card } from "@astryxdesign/core/Card"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

export const metadata: Metadata = {
  title: "Política de Privacidade (LGPD) — Pratio",
}

export default function PaginaPrivacidade() {
  return (
    <Layout
      contentWidth={780}
      header={
        <LayoutHeader hasDivider>
          <Heading level={1}>Política de Privacidade</Heading>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <Card>
            <VStack gap={4}>
              <Text type="supporting">Versão 2026-12-v1</Text>
              <Heading level={2}>1. Papéis na LGPD</Heading>
              <Text>
                O negócio no qual você realiza o pedido atua como Controlador dos seus dados
                pessoais. A plataforma Pratio atua como Operadora, fornecendo a infraestrutura
                segura e isolada para gestão dos pedidos.
              </Text>
              <Heading level={2}>2. Dados coletados e finalidade</Heading>
              <Text>
                Coletamos apenas o necessário para registrar, confirmar, preparar e entregar o seu
                pedido: nome, telefone com DDD, observações do pedido e endereço (somente quando a
                entrega é escolhida).
              </Text>
              <Heading level={2}>3. Comunicações de marketing</Heading>
              <Text>
                O envio de novidades, promoções ou novos cardápios depende de autorização explícita
                e separada (opt-in), desmarcada por padrão, que pode ser revogada a qualquer momento
                junto ao negócio.
              </Text>
              <Heading level={2}>4. Retenção e direitos do titular</Heading>
              <Text>
                Os registros de pedidos são mantidos pelo prazo necessário para atendimento,
                histórico comercial e obrigações legais. Você pode solicitar confirmação, correção
                ou revogação de marketing diretamente ao negócio responsável. Consulte também os{" "}
                <Link href="/termos">Termos de Uso</Link>.
              </Text>
            </VStack>
          </Card>
        </LayoutContent>
      }
    />
  )
}
