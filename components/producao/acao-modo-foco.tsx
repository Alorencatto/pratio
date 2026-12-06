"use client"

import { Button } from "@astryxdesign/core/Button"

import type { ISODateString } from "@/lib/domain/datas"
import { urlDoModoFoco } from "@/lib/domain/producao-foco"

/** Abre o modo foco de um dia (RF-505/803, #150). */
export function AcaoModoFoco({
  data,
  incluirPendentes,
  desabilitado = false,
  variant = "secondary",
}: {
  data: ISODateString
  incluirPendentes: boolean
  desabilitado?: boolean
  variant?: "primary" | "secondary" | "ghost"
}) {
  return (
    <Button
      label="Modo foco"
      variant={variant}
      size="lg"
      isDisabled={desabilitado}
      href={desabilitado ? undefined : urlDoModoFoco({ data, incluirPendentes })}
      className="pratio-acao-modo-foco"
    />
  )
}
