"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Switch } from "@astryxdesign/core/Switch"
import { useRouter } from "next/navigation"

import type { ISODateString } from "@/lib/domain/datas"
import { urlDaFolhaDeProducao } from "@/lib/domain/producao-impressao"

/**
 * Ações da pré-visualização: imprimir pelo diálogo do navegador, incluir preparo e voltar.
 * Somem na mídia de impressão (classe `pratio-folha-nao-imprimir`).
 */
export function AcoesDaFolha({
  voltarHref,
  periodo,
  incluirPreparo,
}: {
  voltarHref: string
  periodo: { de: ISODateString; ate: ISODateString; incluirPendentes: boolean }
  incluirPreparo: boolean
}) {
  const router = useRouter()
  return (
    <HStack gap={3} vAlign="center" wrap="wrap" className="pratio-folha-nao-imprimir">
      <Button label="Imprimir" variant="primary" size="lg" onClick={() => window.print()} />
      <Switch
        label="Incluir preparo"
        value={incluirPreparo}
        onChange={(marcado) =>
          router.push(urlDaFolhaDeProducao({ ...periodo, incluirPreparo: marcado }))
        }
      />
      <Button label="Voltar à produção" variant="secondary" size="lg" href={voltarHref} />
    </HStack>
  )
}

/** Botão de nova tentativa no erro da folha (RF-511). */
export function AcaoTentarDeNovoDaFolha() {
  const router = useRouter()
  return <Button label="Tentar de novo" variant="primary" size="sm" onClick={() => router.refresh()} />
}
