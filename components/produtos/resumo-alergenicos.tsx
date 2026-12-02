import { Badge } from "@astryxdesign/core/Badge"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

interface AlergenicoProduto {
  chave: string
  estado: "CONTEM" | "PODE_CONTER" | "DESCONHECIDO" | "NAO_CONTEM"
  origem: string
}

export interface ResumoAlergenicosProdutoData {
  estado: "PENDENTE" | "REVISADO"
  ingredientes: string[]
  alergenicos: AlergenicoProduto[]
}

const rotulos = { CONTEM: "contém", PODE_CONTER: "pode conter", DESCONHECIDO: "desconhecido", NAO_CONTEM: "não contém" } as const

export function ResumoAlergenicos({ dados }: { dados: ResumoAlergenicosProdutoData | null }) {
  if (!dados) return null
  const pendente = dados.estado === "PENDENTE"
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center"><Heading level={2}>Ingredientes e alergênicos</Heading><Badge label={pendente ? "revisão pendente" : "revisado"} variant={pendente ? "warning" : "success"} /></HStack>
      <Text type="supporting">{dados.ingredientes.length ? dados.ingredientes.join(", ") : "A composição ainda não foi derivada."}</Text>
      {pendente ? <Text type="supporting">Não é possível afirmar ausência de alergênicos antes da revisão.</Text> : dados.alergenicos.length ? dados.alergenicos.map((item) => <HStack key={item.chave} gap={2} vAlign="center"><Text>{item.chave}</Text><Badge label={rotulos[item.estado]} variant={item.estado === "CONTEM" ? "error" : item.estado === "DESCONHECIDO" ? "neutral" : "warning"} /></HStack>) : <Text type="supporting">Revisado: nenhum alergênico declarado.</Text>}
    </VStack>
  )
}
