import type { Metadata } from "next"
import { Card } from "@astryxdesign/core/Card"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

export const metadata: Metadata = {
  title: "Termos de Uso — Pratio",
}

export default function PaginaTermos() {
  return (
    <Layout
      contentWidth={780}
      header={
        <LayoutHeader hasDivider>
          <Heading level={1}>Termos de Uso</Heading>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <Card>
            <VStack gap={4}>
              <Text type="supporting">Versão 2026-12-v1</Text>
              <Heading level={2}>1. Sobre a plataforma</Heading>
              <Text>
                O Pratio fornece tecnologia para produtores artesanais e marmitarias organizarem
                cardápios, pedidos, produção e entregas. Cada negócio cadastrado é responsável pelos
                produtos oferecidos, preços, prazos, preparo, rotulagem e entregas.
              </Text>
              <Heading level={2}>2. Pedidos pela vitrine</Heading>
              <Text>
                Ao confirmar um pedido, os dados informados (nome, telefone, itens escolhidos e,
                quando aplicável, endereço de entrega) são encaminhados exclusivamente ao negócio
                escolhido para preparo, comunicação sobre o pedido e entrega ou retirada.
              </Text>
              <Heading level={2}>3. Privacidade e dados pessoais</Heading>
              <Text>
                O tratamento dos dados pessoais segue a{" "}
                <Link href="/privacidade">Política de Privacidade</Link> e a Lei Geral de Proteção
                de Dados (LGPD).
              </Text>
            </VStack>
          </Card>
        </LayoutContent>
      }
    />
  )
}
