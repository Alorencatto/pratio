"use client"

import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Switch } from "@astryxdesign/core/Switch"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"

import type { ISODateString } from "@/lib/domain/datas"
import {
  atalhoDoPeriodo,
  periodoDoAtalho,
  type AtalhoDePeriodo,
} from "@/lib/domain/producao-compras"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

interface Periodo {
  de: ISODateString
  ate: ISODateString
  incluirPendentes: boolean
}

/** Filtros da tela de produção. O período vai para a URL; o servidor recalcula com os mesmos critérios da API. */
export function FiltrosDeProducao({ periodo, hoje }: { periodo: Periodo; hoje: ISODateString }) {
  const router = useRouter()
  const atalho = atalhoDoPeriodo(periodo, hoje)

  function irPara(proximo: Periodo) {
    const ate = proximo.ate < proximo.de ? proximo.de : proximo.ate
    const consulta = new URLSearchParams({
      de: proximo.de,
      ate,
      incluirPendentes: String(proximo.incluirPendentes),
    })
    router.push(`/producao?${consulta}`)
  }

  function aplicar(parcial: Partial<Periodo>) {
    irPara({ ...periodo, ...parcial })
  }

  function escolherAtalho(valor: string) {
    if (valor === "personalizado") return
    const datas = periodoDoAtalho(valor as Exclude<AtalhoDePeriodo, "personalizado">, hoje)
    irPara({ ...periodo, ...datas })
  }

  return (
    <VStack gap={3}>
      <SegmentedControl
        label="Atalhos de período"
        value={atalho === "personalizado" ? "personalizado" : atalho}
        onChange={escolherAtalho}
        size="sm"
      >
        <SegmentedControlItem value="hoje" label="Hoje" />
        <SegmentedControlItem value="amanha" label="Amanhã" />
        <SegmentedControlItem value="semana" label="Esta semana" />
        {atalho === "personalizado" ? (
          <SegmentedControlItem value="personalizado" label="Personalizado" isDisabled />
        ) : null}
      </SegmentedControl>
      <HStack gap={3} vAlign="end" wrap="wrap">
        <DateInput
          label="De"
          value={periodo.de as DataAstryx}
          onChange={(valor) => valor && aplicar({ de: valor as ISODateString })}
          presentation="adaptive-bottom-sheet"
        />
        <DateInput
          label="Até"
          value={periodo.ate as DataAstryx}
          onChange={(valor) => valor && aplicar({ ate: valor as ISODateString })}
          presentation="adaptive-bottom-sheet"
        />
      </HStack>
      <Switch
        label="Incluir pedidos pendentes"
        value={periodo.incluirPendentes}
        onChange={(valor) => aplicar({ incluirPendentes: valor })}
      />
      <Text color="secondary">
        Por padrão contam só pedidos confirmados, em produção ou prontos. Pendentes ainda não foram confirmados e podem
        mudar. Período de no máximo 31 dias.
      </Text>
    </VStack>
  )
}
