import { Card } from "@astryxdesign/core/Card"
import { Link } from "@astryxdesign/core/Link"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { Metadata } from "next"

import { DOCUMENTOS_LEGAIS } from "@/lib/config/documentos-legais"

export const metadata: Metadata = { title: "Política de Privacidade e DPA" }

export default function PrivacidadePage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Card padding={6}>
        <VStack gap={4}>
          <Heading level={1}>Política de Privacidade e Acordo de Tratamento (DPA)</Heading>
          <Text size="sm" color="secondary">
            Versão {DOCUMENTOS_LEGAIS.versaoPrivacidade} · Documento de piloto (sujeito a revisão jurídica antes do lançamento público).
          </Text>

          <Heading level={2}>1. Papéis na LGPD</Heading>
          <Text>
            Para dados dos clientes finais que fazem pedidos na vitrine de um produtor, o produtor atua como Controlador
            e o Pratio atua como Operador. Para dados cadastrais da conta do próprio produtor, o Pratio atua como
            Controlador.
          </Text>

          <Heading level={2}>2. Minimização e escopo de dados no MVP</Heading>
          <Text>
            Coletamos apenas os dados necessários para processar e acompanhar pedidos (nome, telefone, endereço quando
            houver entrega e observações do pedido). Dados sensíveis de saúde ou perfil nutricional não são coletados no
            MVP. O consentimento para comunicações de marketing é separado do consentimento para o pedido.
          </Text>

          <Heading level={2}>3. Retenção e segurança</Heading>
          <Text>
            Dados de pedidos são mantidos por até 5 anos para histórico financeiro do produtor; logs operacionais e de
            notificação são mantidos por 6 a 12 meses. Todo acesso de suporte por impersonação exige motivo registrado e
            gera trilha de auditoria imutável.
          </Text>

          <Heading level={2}>4. Direitos do titular</Heading>
          <Text>
            Titulares podem solicitar acesso, correção ou anonimização de seus dados diretamente ao produtor responsável
            ou pelo canal {DOCUMENTOS_LEGAIS.emailPrivacidade}. A anonimização remove nome, telefone, e-mail, documento
            e endereços preservando apenas agregados financeiros sem identificação pessoal.
          </Text>

          <section id="dpa">
            <VStack gap={2}>
              <Heading level={2}>5. DPA simples (Controlador Produtor / Operadora Pratio)</Heading>
              <Text>
                Versão {DOCUMENTOS_LEGAIS.versaoDpa}: o Pratio trata os dados dos clientes exclusivamente conforme as
                funcionalidades contratadas pelo produtor, garante isolamento lógico por negócio, backups cifrados,
                ausência de dados pessoais em logs técnicos e notificação em caso de incidente de segurança relevante.
              </Text>
            </VStack>
          </section>

          <Text size="sm" color="secondary">
            Consulte também os <Link href={DOCUMENTOS_LEGAIS.urlTermos}>Termos de Uso (versão {DOCUMENTOS_LEGAIS.versaoTermos})</Link>.
          </Text>
        </VStack>
      </Card>
    </main>
  )
}
