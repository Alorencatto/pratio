"use client"

import { Button } from "@astryxdesign/core/Button"
import { Grid } from "@astryxdesign/core/Grid"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"

import { rotuloDaSituacao, type SituacaoDoDia } from "@/lib/domain/agenda"
import { diaDaSemana } from "@/lib/domain/agenda"
import type { ISODateString } from "@/lib/domain/datas"
import { formatarReais } from "@/lib/domain/rotulos"

export type DiaDaAgenda = {
  data: ISODateString
  pedidos: number
  unidades: number
  faturamentoCentavos: number | null
  situacao: SituacaoDoDia
  motivoBloqueio: string | null
}

const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]

function variante(situacao: SituacaoDoDia): "success" | "warning" | "error" | "neutral" | "accent" {
  if (situacao === "LIVRE") return "success"
  if (situacao === "QUASE_CHEIO") return "warning"
  if (situacao === "LOTADO" || situacao === "BLOQUEADO") return "error"
  return "neutral"
}

function resumo(dia: DiaDaAgenda) {
  const valor = dia.faturamentoCentavos === null ? "" : ` · ${formatarReais(dia.faturamentoCentavos)}`
  return `${dia.pedidos} ped. · ${dia.unidades} un.${valor}`
}

export function CalendarioDaAgenda({
  dias,
  selecionado,
  aoSelecionar,
}: {
  dias: DiaDaAgenda[]
  selecionado: ISODateString | null
  aoSelecionar: (data: ISODateString) => void
}) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  if (celular) return <ListaSemanal dias={dias} selecionado={selecionado} aoSelecionar={aoSelecionar} />

  const primeiro = dias[0]
  const vazios = primeiro ? diaDaSemana(primeiro.data) : 0
  return (
    <VStack gap={2}>
      <Grid columns={7} gap={2}>
        {DIAS.map((dia) => <Text key={dia} color="secondary" size="sm">{dia}</Text>)}
      </Grid>
      <Grid columns={7} gap={2}>
        {Array.from({ length: vazios }, (_, indice) => <VStack key={`vazio-${indice}`} gap={0} />)}
        {dias.map((dia) => (
          <Button
            key={dia.data}
            label={`${Number(dia.data.slice(8))} ${rotuloDaSituacao(dia.situacao, dia.motivoBloqueio)} ${resumo(dia)}`}
            tooltip={`${rotuloDaSituacao(dia.situacao, dia.motivoBloqueio)} · ${resumo(dia)}`}
            icon={<StatusDot variant={variante(dia.situacao)} label={rotuloDaSituacao(dia.situacao, dia.motivoBloqueio)} />}
            variant={selecionado === dia.data ? "secondary" : "ghost"}
            width="100%"
            onClick={() => aoSelecionar(dia.data)}
          >
            {`${Number(dia.data.slice(8))} · ${dia.pedidos}/${dia.unidades}`}
          </Button>
        ))}
      </Grid>
    </VStack>
  )
}

function ListaSemanal({
  dias,
  selecionado,
  aoSelecionar,
}: {
  dias: DiaDaAgenda[]
  selecionado: ISODateString | null
  aoSelecionar: (data: ISODateString) => void
}) {
  const semanas: DiaDaAgenda[][] = []
  for (const dia of dias) {
    if (!semanas.length || diaDaSemana(dia.data) === 0) semanas.push([])
    semanas.at(-1)?.push(dia)
  }
  return (
    <VStack gap={4}>
      {semanas.map((semana) => (
        <VStack key={semana[0]?.data} gap={2}>
          <Heading level={3}>Semana de {semana[0]?.data.slice(8)}/{semana[0]?.data.slice(5, 7)}</Heading>
          <List hasDividers>
            {semana.map((dia) => (
              <ListItem
                key={dia.data}
                label={`${DIAS[diaDaSemana(dia.data)]} ${dia.data.slice(8)}/${dia.data.slice(5, 7)}`}
                description={`${rotuloDaSituacao(dia.situacao, dia.motivoBloqueio)} · ${resumo(dia)}`}
                onClick={() => aoSelecionar(dia.data)}
                isSelected={selecionado === dia.data}
              />
            ))}
          </List>
        </VStack>
      ))}
    </VStack>
  )
}

export function LegendaDaAgenda() {
  return (
    <HStack gap={3} wrap="wrap">
      <Text size="sm" color="secondary">Cada dia mostra pedidos/unidades.</Text>
      {(["LIVRE", "QUASE_CHEIO", "LOTADO", "BLOQUEADO", "FECHADO"] as const).map((situacao) => (
        <HStack key={situacao} gap={1} vAlign="center">
          <StatusDot variant={variante(situacao)} label={rotuloDaSituacao(situacao)} />
          <Text size="sm">{rotuloDaSituacao(situacao)}</Text>
        </HStack>
      ))}
    </HStack>
  )
}
