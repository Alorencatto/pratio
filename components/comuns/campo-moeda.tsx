"use client"

import { TextInput } from "@astryxdesign/core/TextInput"

const formatadorBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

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
  return (
    <TextInput
      id={id}
      label={label}
      description={description}
      inputMode="numeric"
      value={formatadorBRL.format(value / 100)}
      onChange={(texto) => {
        const digitos = texto.replace(/\D/g, "")
        onChange(digitos === "" ? 0 : Number.parseInt(digitos, 10))
      }}
      status={status}
    />
  )
}
