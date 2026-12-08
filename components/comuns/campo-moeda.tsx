"use client"

import { TextInput } from "@astryxdesign/core/TextInput"
import { useState } from "react"

import { formatarMoeda } from "@/lib/domain/formatacao"

interface CampoMoedaProps {
  label: string
  /** Valor em CENTAVOS (inteiro). */
  value: number
  onChange: (centavos: number) => void
  status?: { type: "error"; message: string }
  id?: string
  description?: string
}

/** Exibe "R$ 12,34" e grava centavos (inteiro) no estado do formulário (seção 21.8). */
export function CampoMoeda({ label, value, onChange, status, id, description }: CampoMoedaProps) {
  const [sinalNegativoPendente, setSinalNegativoPendente] = useState(false)
  const ehNegativo = value < 0 || sinalNegativoPendente
  const valorExibido = sinalNegativoPendente && value === 0 ? "-" : formatarMoeda(value)
  const statusFinal =
    status ?? (ehNegativo ? { type: "error" as const, message: "O valor não pode ser negativo." } : undefined)

  return (
    <TextInput
      id={id}
      label={label}
      description={description}
      inputMode="numeric"
      value={valorExibido}
      onChange={(texto) => {
        const temSinalNegativo = texto.includes("-")
        const digitos = texto.replace(/\D/g, "")
        if (temSinalNegativo) {
          setSinalNegativoPendente(digitos === "")
          onChange(digitos === "" ? 0 : -Number.parseInt(digitos, 10))
          return
        }
        setSinalNegativoPendente(false)
        onChange(digitos === "" ? 0 : Number.parseInt(digitos, 10))
      }}
      status={statusFinal}
    />
  )
}
