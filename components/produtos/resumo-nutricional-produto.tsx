"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Banner } from "@astryxdesign/core/Banner"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Link } from "@astryxdesign/core/Link"
import { List, ListItem } from "@astryxdesign/core/List"
import { ProgressBar } from "@astryxdesign/core/ProgressBar"
import { proportional, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState, type ReactNode } from "react"

import { TabelaPaginada } from "@/components/comuns/tabela-paginada"
import { formatarNutriente } from "@/lib/domain/formatacao"

export interface CalculoNutricionalProduto {
  estado: "COMPLETO" | "INCOMPLETO" | "DESATUALIZADO"
  faltantes: string[]
  cobertura: { total: number; conhecidos: number; desconhecidos: number; obrigatoriosFaltantes: string[] }
  calculadoEm: string | null
  nutrientes: Array<{
    chave: string
    nome: string
    grupo: string | null
    valorPorPorcao: string | null
    valorPor100: string | null
    estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"
    unidade: "KCAL" | "G" | "MG" | "UG"
  }>
}

export interface ExplicacaoNutricional {
  preparo: Array<{ id: string; nome: string; texto: string; faltantes: string[] }>
  faltantesPorInsumo: Array<{ insumoId: string; nome: string; chaves: string[] }>
}

interface LinhaNutriente extends Record<string, unknown> {
  chave: string
  nome: string
  grupo: string
  porcao: string
  por100: string
  estado: "CONHECIDO" | "TRACO" | "DESCONHECIDO"
}

const ESTADO = {
  COMPLETO: { label: "completo", variant: "success" as const },
  DESATUALIZADO: { label: "desatualizado", variant: "warning" as const },
  INCOMPLETO: { label: "incompleto", variant: "warning" as const },
}
const GRUPO_ABERTO = "Macronutrientes"

function textoValor(valor: string | null, estado: LinhaNutriente["estado"], unidade: "KCAL" | "G" | "MG" | "UG") {
  if (estado === "DESCONHECIDO" || valor === null) return "—"
  if (estado === "TRACO") return "traço"
  return formatarNutriente(valor, unidade)
}

function rotuloDasChaves(chaves: string[], nutrientes: CalculoNutricionalProduto["nutrientes"]) {
  const nomes = new Map(nutrientes.map((item) => [item.chave, item.nome]))
  const rotulos = chaves.map((chave) => nomes.get(chave) ?? chave.replaceAll("_", " "))
  if (rotulos.length <= 4) return rotulos.join(", ")
  return `${rotulos.slice(0, 3).join(", ")} e mais ${rotulos.length - 3}`
}

const colunas: TableColumn<LinhaNutriente>[] = [
  { key: "nome", header: "Nutriente", width: proportional(2, { minWidth: 140 }), renderCell: (item) => item.nome },
  { key: "porcao", header: "Porção", width: proportional(1, { minWidth: 88 }), renderCell: (item) => item.porcao },
  { key: "por100", header: "Por 100", width: proportional(1, { minWidth: 88 }), renderCell: (item) => item.por100 },
]

function GatilhoColapsavel({ titulo, quantidade, aberto }: { titulo: string; quantidade: number; aberto: boolean }) {
  return (
    <HStack gap={2} vAlign="center" wrap="wrap">
      <Text weight="semibold">{titulo}</Text>
      <Badge label={`${quantidade}`} variant="neutral" />
      <Badge label={aberto ? "aberto" : "recolhido · mostrar"} variant={aberto ? "info" : "neutral"} />
    </HStack>
  )
}

function SecaoColapsavel({
  titulo,
  quantidade,
  children,
  defaultIsOpen = false,
}: {
  titulo: string
  quantidade: number
  children: ReactNode
  defaultIsOpen?: boolean
}) {
  const [aberto, setAberto] = useState(defaultIsOpen)
  return (
    <Collapsible
      isOpen={aberto}
      onOpenChange={setAberto}
      chevronPosition="start"
      trigger={<GatilhoColapsavel titulo={titulo} quantidade={quantidade} aberto={aberto} />}
    >
      <VStack gap={2}>{children}</VStack>
    </Collapsible>
  )
}

export function ResumoNutricionalProduto({
  calculo,
  explicacao,
  pendenciasDoRotulo = 0,
}: {
  calculo: CalculoNutricionalProduto | null
  explicacao?: ExplicacaoNutricional | null
  pendenciasDoRotulo?: number
}) {
  if (!calculo) {
    return (
      <VStack gap={2}>
        <Heading level={2}>Dados nutricionais</Heading>
        <EmptyState
          title="Sem cálculo ainda"
          description="Salve os itens da receita para gerar a tabela nutricional."
          isCompact
        />
      </VStack>
    )
  }

  const estado =
    calculo.estado === "COMPLETO" && pendenciasDoRotulo > 0
      ? { label: `rótulo com ${pendenciasDoRotulo} ${pendenciasDoRotulo === 1 ? "pendência" : "pendências"}`, variant: "warning" as const }
      : ESTADO[calculo.estado]
  const faltantes = explicacao?.faltantesPorInsumo ?? []
  const linhas: LinhaNutriente[] = calculo.nutrientes.map((nutriente) => ({
    chave: nutriente.chave,
    nome: nutriente.nome,
    grupo: nutriente.grupo ?? "Outros",
    porcao: textoValor(nutriente.valorPorPorcao, nutriente.estado, nutriente.unidade),
    por100: textoValor(nutriente.valorPor100, nutriente.estado, nutriente.unidade),
    estado: nutriente.estado,
  }))
  const grupos = [...new Set(linhas.map((linha) => linha.grupo))]
  const macros = linhas.filter((linha) => linha.grupo === GRUPO_ABERTO)
  const outrosGrupos = grupos.filter((grupo) => grupo !== GRUPO_ABERTO)

  return (
    <VStack gap={3}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="center" wrap="wrap">
          <Heading level={2}>Dados nutricionais</Heading>
          <Badge label={estado.label} variant={estado.variant} />
        </HStack>
        <ProgressBar
          label="Cobertura nutricional"
          value={calculo.cobertura.conhecidos}
          max={Math.max(calculo.cobertura.total, 1)}
          hasValueLabel
          formatValueLabel={(value, max) => `${value} de ${max}`}
          variant={calculo.estado === "COMPLETO" ? "success" : "warning"}
        />
        {outrosGrupos.length ? (
          <Text type="supporting">Macronutrientes ficam visíveis. Minerais, vitaminas e detalhes extras estão recolhidos — use Mostrar.</Text>
        ) : null}
      </VStack>

      {faltantes.length ? (
        <Banner
          status="warning"
          title={`${faltantes.length} ${faltantes.length === 1 ? "insumo sem nutrição" : "insumos sem nutrição"}`}
          description="Abra o cadastro e complete os nutrientes faltantes."
          collapsible={{ defaultIsOpen: true }}
        >
          <List density="compact" hasDividers>
            {faltantes.map((item) => (
              <ListItem
                key={item.insumoId}
                itemKey={item.insumoId}
                label={<Link href={`/insumos/${item.insumoId}`}>{item.nome}</Link>}
                description={rotuloDasChaves(item.chaves, calculo.nutrientes)}
                endContent={<Badge label={`${item.chaves.length}`} variant="warning" />}
              />
            ))}
          </List>
        </Banner>
      ) : null}

      {calculo.cobertura.conhecidos === 0 ? (
        <EmptyState
          title="Nenhum nutriente calculado"
          description="Assim que os insumos tiverem macros, a tabela preenche sozinha."
          isCompact
        />
      ) : (
        <VStack gap={3}>
          {macros.length ? (
            <VStack gap={2}>
              <Heading level={3}>{GRUPO_ABERTO}</Heading>
              <TabelaPaginada data={macros} columns={colunas} idKey="chave" rotulo={`Paginação de ${GRUPO_ABERTO}`} />
            </VStack>
          ) : null}
          {outrosGrupos.map((grupo) => {
            const dados = linhas.filter((linha) => linha.grupo === grupo)
            return (
              <SecaoColapsavel key={grupo} titulo={grupo} quantidade={dados.length}>
                <TabelaPaginada data={dados} columns={colunas} idKey="chave" rotulo={`Paginação de ${grupo}`} />
              </SecaoColapsavel>
            )
          })}
        </VStack>
      )}

      {explicacao?.preparo.length ? (
        <SecaoColapsavel titulo="Peso cru e preparado" quantidade={explicacao.preparo.length}>
          <List density="compact" hasDividers>
            {explicacao.preparo.map((item) => (
              <ListItem key={`${item.id}:${item.texto}`} itemKey={`${item.id}:${item.texto}`} label={item.nome} description={item.texto} />
            ))}
          </List>
        </SecaoColapsavel>
      ) : null}
    </VStack>
  )
}
