"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { List, ListItem } from "@astryxdesign/core/List"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

/**
 * Checklist de progresso (RF-003). Os itens que dependem de módulos futuros aparecem como "Em breve":
 * o insumo e o produto chegam com as fatias S2 e S3, o cardápio e o compartilhamento com a S5.
 */
const ITENS = [
  { rotulo: "Cadastrar o primeiro insumo", descricao: "Ingredientes e embalagens, com o preço de compra.", emBreve: true },
  { rotulo: "Criar o primeiro produto", descricao: "Com custo calculado e preço sugerido.", emBreve: true },
  { rotulo: "Publicar o primeiro cardápio", descricao: "Escolha o que vai estar disponível nos próximos dias.", emBreve: true },
  { rotulo: "Compartilhar o link da vitrine", descricao: "Envie por WhatsApp ou QR code.", emBreve: true },
]

export function ChecklistDeAtivacao() {
  return (
    <VStack gap={5}>
      <Banner
        status="info"
        title="Seu negócio está criado"
        description="Os próximos passos ficam disponíveis conforme os módulos forem chegando. Você pode sair agora e voltar depois."
        container="section"
      />
      <List density="spacious">
        {ITENS.map((item) => (
          <ListItem
            key={item.rotulo}
            label={item.rotulo}
            description={<Text type="supporting" color="secondary">{item.descricao}</Text>}
            endContent={<StatusDot variant="neutral" label="Em breve" />}
          />
        ))}
      </List>
    </VStack>
  )
}
