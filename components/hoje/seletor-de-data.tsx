"use client"

import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { useRouter } from "next/navigation"

import type { ISODateString } from "@/lib/domain/datas"

/** Troca o dia do painel pela URL (`?data=`), que é o que o servidor lê no fuso do negócio. */
type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

export function SeletorDeData({ data, hoje, rota = "/hoje" }: { data: ISODateString; hoje: ISODateString; rota?: string }) {
  const router = useRouter()
  return (
    <HStack gap={2} vAlign="end" wrap="wrap">
      <DateInput
        label="Data"
        value={data as DataAstryx}
        onChange={(valor) => {
          if (valor) router.push(`${rota}?data=${valor}`)
        }}
        presentation="adaptive-bottom-sheet"
      />
      {data === hoje ? null : <Button label="Voltar para hoje" variant="secondary" size="md" onClick={() => router.push(rota)} />}
    </HStack>
  )
}
