"use client"

import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Switch } from "@astryxdesign/core/Switch"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"

import type { ISODateString } from "@/lib/domain/datas"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

interface Periodo {
  de: ISODateString
  ate: ISODateString
  incluirPendentes: boolean
}

/** Filtros da tela de produção. O período vai para a URL; o servidor recalcula com os mesmos critérios da API. */
export function FiltrosDeProducao({ periodo }: { periodo: Periodo }) {
  const router = useRouter()

  function aplicar(proximo: Partial<Periodo>) {
    const dados = { ...periodo, ...proximo }
    const ate = dados.ate < dados.de ? dados.de : dados.ate
    const consulta = new URLSearchParams({ de: dados.de, ate, incluirPendentes: String(dados.incluirPendentes) })
    router.push(`/producao?${consulta}`)
  }

  return (
    <VStack gap={3}>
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
