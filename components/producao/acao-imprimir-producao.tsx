"use client"

import { Button } from "@astryxdesign/core/Button"

import type { ISODateString } from "@/lib/domain/datas"
import { urlDaFolhaDeProducao } from "@/lib/domain/producao-impressao"

/**
 * Abre a folha enxuta de impressão do período aberto (RF-511).
 * Sem produção o botão fica desabilitado com a explicação do critério de aceite.
 */
export function AcaoImprimirProducao({
  periodo,
  desabilitado,
}: {
  periodo: { de: ISODateString; ate: ISODateString; incluirPendentes: boolean }
  desabilitado: boolean
}) {
  return (
    <Button
      label="Imprimir produção"
      variant="secondary"
      size="lg"
      isDisabled={desabilitado}
      tooltip={desabilitado ? "Sem produção neste período" : undefined}
      href={desabilitado ? undefined : urlDaFolhaDeProducao(periodo)}
    />
  )
}
