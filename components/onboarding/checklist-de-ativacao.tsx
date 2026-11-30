"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { List, ListItem } from "@astryxdesign/core/List"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ProgressoDeAtivacao } from "@/lib/services/onboarding"

const ITENS = [
  {
    chave: "insumo",
    rotulo: "Cadastrar o primeiro insumo",
    descricao: "Ingredientes e embalagens, com o preço de compra.",
    href: "/insumos/novo",
  },
  {
    chave: "receita",
    rotulo: "Criar a primeira receita",
    descricao: "Rendimento, ingredientes e preparo.",
    href: "/receitas/nova",
  },
  {
    chave: "produto",
    rotulo: "Criar o primeiro produto",
    descricao: "Custo calculado e preço sugerido.",
    href: "/produtos/novo",
  },
  {
    chave: "cardapioPublicado",
    rotulo: "Publicar e compartilhar o cardápio",
    descricao: "Escolha os dias e envie o link por WhatsApp.",
    href: "/cardapios",
  },
] as const

/** Checklist de ativação com progresso real do catálogo e da vitrine (RF-003). */
export function ChecklistDeAtivacao({ progresso }: { progresso: ProgressoDeAtivacao }) {
  const feitos = ITENS.filter((item) => progresso[item.chave]).length
  return (
    <VStack gap={5}>
      <Banner
        status="success"
        title="Seu negócio está criado"
        description="Siga os passos abaixo para receber o primeiro pedido. Você pode sair agora e continuar depois."
        container="section"
        collapsible={false}
      />
      <Text weight="semibold">
        {feitos} de {ITENS.length} concluídos
      </Text>
      <List density="spacious">
        {ITENS.map((item) => (
          <ListItem
            key={item.chave}
            label={item.rotulo}
            description={
              <Text type="supporting" color="secondary">
                {item.descricao}
              </Text>
            }
            href={item.href}
            endContent={
              <StatusDot
                variant={progresso[item.chave] ? "success" : "neutral"}
                label={progresso[item.chave] ? "Feito" : "A fazer"}
              />
            }
          />
        ))}
      </List>
    </VStack>
  )
}
