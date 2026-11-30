"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { List, ListItem } from "@astryxdesign/core/List"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

/**
 * Checklist de progresso (RF-003). Os itens que dependem de módulos futuros aparecem como "Em breve":
 * o insumo e o produto chegam com as fatias S2 e S3; cardápios e compartilhamento entram na S5.
 */
const ITENS = [
  { rotulo: "Cadastrar o primeiro insumo", descricao: "Ingredientes e embalagens, com o preço de compra.", href: "/insumos/novo" },
  { rotulo: "Criar a primeira receita", descricao: "Registre o rendimento, os ingredientes e o preparo.", href: "/receitas/nova" },
  { rotulo: "Criar o primeiro produto", descricao: "Com composição, custo calculado e preço sugerido.", href: "/produtos/novo" },
  { rotulo: "Publicar o primeiro cardápio", descricao: "Escolha o que vai estar disponível nos próximos dias.", href: "/cardapios" },
  { rotulo: "Compartilhar o link da vitrine", descricao: "Envie por WhatsApp ou QR code.", href: "/cardapios" },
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
            href={"href" in item ? item.href : undefined}
            endContent={"emBreve" in item ? <StatusDot variant="neutral" label="Em breve" /> : undefined}
          />
        ))}
      </List>
    </VStack>
  )
}
