import { Badge } from "@astryxdesign/core/Badge"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

export interface CalculoNutricionalProduto {
  estado: "COMPLETO" | "INCOMPLETO" | "DESATUALIZADO"
  faltantes: string[]
  cobertura: { total: number; conhecidos: number; desconhecidos: number; obrigatoriosFaltantes: string[] }
  calculadoEm: string | null
  nutrientes: Array<{ chave: string; nome: string; grupo: string | null; valorPorPorcao: string | null; valorPor100: string | null; estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"; unidade: "KCAL" | "G" | "MG" | "UG" }>
}

const situacoes = {
  CONHECIDO: { label: "informado", variant: "success" as const },
  TRACO: { label: "traço", variant: "warning" as const },
  DESCONHECIDO: { label: "desconhecido", variant: "neutral" as const },
}

export function ResumoNutricionalProduto({ calculo }: { calculo: CalculoNutricionalProduto | null }) {
  if (!calculo) return <VStack gap={2}><Heading level={2}>Dados nutricionais</Heading><Text type="supporting">Ainda não há cálculo nutricional para este produto.</Text></VStack>
  const estado = calculo.estado === "COMPLETO" ? { label: "completo", variant: "success" as const } : calculo.estado === "DESATUALIZADO" ? { label: "desatualizado", variant: "warning" as const } : { label: "incompleto", variant: "warning" as const }
  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center"><Heading level={2}>Dados nutricionais</Heading><Badge label={estado.label} variant={estado.variant} /></HStack>
      <Text type="supporting">Cobertura: {calculo.cobertura.conhecidos} de {calculo.cobertura.total} nutrientes informados. Valores desconhecidos permanecem sem número.</Text>
      <VStack gap={2}>{Object.entries(Object.groupBy(calculo.nutrientes, (nutriente) => nutriente.grupo ?? "Outros")).map(([grupo, nutrientes = []]) => <VStack key={grupo} gap={1}><Heading level={3}>{grupo}</Heading>{nutrientes.map((nutriente) => { const situacao = situacoes[nutriente.estado]; return <HStack key={nutriente.chave} gap={3} vAlign="center"><Text>{nutriente.nome}</Text><Text type="supporting">{nutriente.valorPorPorcao === null ? "desconhecido" : `${nutriente.valorPorPorcao} ${nutriente.unidade}`}</Text><Badge label={situacao.label} variant={situacao.variant} /></HStack> })}</VStack>)}</VStack>
      {calculo.faltantes.length ? <Text type="supporting">Faltantes: {calculo.faltantes.join(", ")}. Recalcule após completar a fonte.</Text> : null}
    </VStack>
  )
}
