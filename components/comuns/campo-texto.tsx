"use client"

import { TextInput } from "@astryxdesign/core/TextInput"
import { Controller, type Control, type FieldValues, type Path } from "react-hook-form"

interface CampoTextoProps<T extends FieldValues> {
  control: Control<T>
  name: Path<T>
  label: string
  type?: "text" | "email" | "password" | "tel"
  autoComplete?: string
  description?: string
  placeholder?: string
  isDisabled?: boolean
}

/** TextInput do Astryx ligado ao React Hook Form; o erro do Zod aparece em `status` (seção 21.8). */
export function CampoTexto<T extends FieldValues>({
  control,
  name,
  label,
  type = "text",
  autoComplete,
  description,
  placeholder,
  isDisabled = false,
}: CampoTextoProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <TextInput
          label={label}
          type={type}
          autoComplete={autoComplete}
          description={description}
          placeholder={placeholder}
          value={(field.value as string | undefined) ?? ""}
          onChange={field.onChange}
          onBlur={field.onBlur}
          size="lg"
          isDisabled={isDisabled}
          status={fieldState.error ? { type: "error", message: fieldState.error.message ?? "Valor inválido." } : undefined}
        />
      )}
    />
  )
}
