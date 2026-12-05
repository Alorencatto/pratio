"use client"

import type { ComponentProps } from "react"
import { DateInput } from "@astryxdesign/core/DateInput"
import { TextInput } from "@astryxdesign/core/TextInput"
import type { ISODateString } from "@/lib/domain/datas"

export type DadosDoLote = { validade?: ISODateString; codigoLote?: string }

export function CamposDoLote({ dados, aoAlterar, ocupado, item }: {
  dados: DadosDoLote
  aoAlterar: (dados: DadosDoLote) => void
  ocupado?: boolean
  item?: string
}) {
  const sufixo = item ? ` de ${item}` : ""
  return (
    <>
      <DateInput label={`Validade do lote${sufixo}`} value={dados.validade as ComponentProps<typeof DateInput>["value"]} hasClear isOptional isDisabled={ocupado}
        onChange={(validade) => aoAlterar({ validade: validade as ISODateString | undefined })} />
      <TextInput label={`Código do lote${sufixo}`} value={dados.codigoLote ?? ""} isOptional isDisabled={ocupado}
        onChange={(codigoLote) => aoAlterar({ codigoLote: codigoLote || undefined })} />
    </>
  )
}
