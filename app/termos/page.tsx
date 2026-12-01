import { Card } from "@astryxdesign/core/Card"
import { Link } from "@astryxdesign/core/Link"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"

import { DOCUMENTOS_LEGAIS } from "@/lib/config/documentos-legais"

export const metadata: Metadata = { title: "Termos de Uso" }

export default function TermosPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Card padding={6}>
        <VStack gap={4}>
          <Heading level={1}>Termos de Uso — Pratio</Heading>
          <Text size="sm" color="secondary">
            Versão {DOCUMENTOS_LEGAIS.versaoTermos} · Documento de piloto (sujeito a revisão jurídica antes do lançamento público).
          </Text>
          <Heading level={2}>1. Objeto e papel das partes</Heading>
          <Text>
            O Pratio é uma plataforma de gestão para produtores artesanais e marmitarias sob encomenda (custos, fichas
            técnicas, cardápio digital, pedidos, produção e lista de compras). O produtor é o único responsável pelos
            alimentos produzidos, preços praticados, entregas, regularização sanitária e obrigações fiscais.
          </Text>
          <Heading level={2}>2. Recibos e rotulagem</Heading>
          <Text>
            No MVP, os comprovantes gerados pela plataforma têm caráter estritamente não fiscal. Eventuais informações
            de ingredientes, validade ou preparo são de responsabilidade do produtor.
          </Text>
          <Heading level={2}>3. Conta, acesso e piloto</Heading>
          <Text>
            O acesso de contas convidadas em cortesia durante o piloto fechado pode ser ajustado ou encerrado mediante
            aviso prévio. O produtor é responsável pela guarda de suas credenciais e pelos dados cadastrados em seu
            espaço.
          </Text>
          <Heading level={2}>4. Privacidade e proteção de dados</Heading>
          <Text>
            O tratamento de dados pessoais segue a{" "}
            <Link href={DOCUMENTOS_LEGAIS.urlPrivacidade}>Política de Privacidade e DPA (versão {DOCUMENTOS_LEGAIS.versaoPrivacidade})</Link>.
          </Text>
        </VStack>
      </Card>
    </main>
  )
}
