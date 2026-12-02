import { Badge } from "@astryxdesign/core/Badge"
import { HStack } from "@astryxdesign/core/HStack"
import { Link } from "@astryxdesign/core/Link"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

export interface CalculoNutricionalProduto {
  estado: "COMPLETO" | "INCOMPLETO" | "DESATUALIZADO"
  faltantes: string[]
  cobertura: { total: number; conhecidos: number; desconhecidos: number; obrigatoriosFaltantes: string[] }
  calculadoEm: string | null
  nutrientes: Array<{ chave: string; nome: string; grupo: string | null; valorPorPorcao: string | null; valorPor100: string | null; estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"; unidade: "KCAL" | "G" | "MG" | "UG" }>
}

export interface ExplicacaoNutricional {
  preparo: Array<{ id: string; nome: string; texto: string; faltantes: string[] }>
  faltantesPorInsumo: Array<{ insumoId: string; nome: string; chaves: string[] }>
}

const UNIDADE = { KCAL: "kcal", G: "g", MG: "mg", UG: "µg" }
const ESTADO = { COMPLETO: { label: "completo", variant: "success" as const }, DESATUALIZADO: { label: "desatualizado", variant: "warning" as const }, INCOMPLETO: { label: "incompleto", variant: "warning" as const } }

function textoValor(valor: string | null, estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO", unidade: keyof typeof UNIDADE) {
  if (estado === "DESCONHECIDO" || valor === null) return "desconhecido"
  if (estado === "TRACO") return "traço"
  return `${valor} ${UNIDADE[unidade]}`
}

export function ResumoNutricionalProduto({ calculo, explicacao }: { calculo: CalculoNutricionalProduto | null; explicacao?: ExplicacaoNutricional | null }) {
  if (!calculo) return <VStack gap={2}><Heading level={2}>Dados nutricionais</Heading><Text type="supporting">Ainda não há cálculo nutricional para este item.</Text></VStack>
  const estado = ESTADO[calculo.estado]
  const grupos = Object.entries(Object.groupBy(calculo.nutrientes, (nutriente) => nutriente.grupo ?? "Outros"))
  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center" wrap="wrap">
        <Heading level={2}>Dados nutricionais</Heading>
        <Badge label={estado.label} variant={estado.variant} />
        <Badge label="cálculo" variant="neutral" />
      </HStack>
      <Text type="supporting">{calculo.cobertura.conhecidos} de {calculo.cobertura.total} nutrientes. Valores desconhecidos permanecem sem número.</Text>
      {explicacao?.faltantesPorInsumo.map((item) => (
        <Text key={item.insumoId}>Falta em <Link href={`/insumos/${item.insumoId}`}>{item.nome}</Link>: {item.chaves.join(", ")}.</Text>
      ))}
      {grupos.map(([grupo, nutrientes = []]) => (
        <VStack key={grupo} gap={1}>
          <Heading level={3}>{grupo}</Heading>
          {nutrientes.map((nutriente) => (
            <HStack key={nutriente.chave} gap={3} wrap="wrap">
              <Text>{nutriente.nome}</Text>
              <Text type="supporting">porção {textoValor(nutriente.valorPorPorcao, nutriente.estado, nutriente.unidade)}</Text>
              <Text type="supporting">por 100 {textoValor(nutriente.valorPor100, nutriente.estado, nutriente.unidade)}</Text>
            </HStack>
          ))}
        </VStack>
      ))}
      {explicacao?.preparo.length ? (
        <VStack gap={1}>
          <Heading level={3}>Peso cru e preparado</Heading>
          {explicacao.preparo.map((item) => <Text key={`${item.id}:${item.texto}`}>{item.nome}: {item.texto}</Text>)}
        </VStack>
      ) : null}
    </VStack>
  )
}
