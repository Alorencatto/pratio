# components.md

Projeto: Pratio (Next.js 16 App Router, React 19, TypeScript). UI: Astryx Design System 0.7.17 (`@astryxdesign/core`, tema `@astryxdesign/theme-neutral`), importado sempre por caminho (`@astryxdesign/core/Button`). CSS: Tailwind 4 apenas como ponte de camadas; sem shadcn/Radix/Sonner; sem `<div>/<button>/<a>` crus (ESLint). Idioma da UI: pt-BR.

Os primitivos de UI (Button, TextInput, Card, Banner, Table, Selector, NumberInput, DateInput, EmptyState, Stepper, Dialog, Toast, AppShell, SideNav, TopNav) vêm de `@astryxdesign/core` (node_modules) e não têm cópia local. Uso no repo (contagem de imports): VStack 31, Text 30, Button 26, Banner 21, HStack 17, TextInput 15, Selector 12, Layout 12, Card 10, NumberInput 9, EmptyState 9, Table 8, Link 8, TextArea 6, Toast 5, Switch 5, StatusDot 5, List 5, DateInput 5, CheckboxInput 4, Stepper 2, Dialog 1. Não usados: Skeleton, BottomSheet, MobileNav, RadioList (1), SegmentedControl.

API essencial do Astryx: textos em `label` (Button, Badge), Text/Heading/Link usam children; booleanos começam com `is`/`has`; inputs usam `value` e `onChange`. Button: `variant` primary|secondary|ghost|destructive, `size` sm|md|lg (padrão md, cerca de 32 px de altura no Pixel 7), `type` padrão `button`.

## Componentes compartilhados locais

## CampoMoeda
- Arquivo: `components/comuns/campo-moeda.tsx`
- Campo de dinheiro: mostra R$ e grava centavos inteiros.

### `components/comuns/campo-moeda.tsx`

```tsx
"use client"

import { TextInput } from "@astryxdesign/core/TextInput"

const formatadorBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

interface CampoMoedaProps {
  label: string
  /** Valor em CENTAVOS (inteiro). */
  value: number
  onChange: (centavos: number) => void
  status?: { type: "error"; message: string }
}

/** Exibe "R$ 12,34" e grava centavos (inteiro) no estado do formulário (seção 21.8). */
export function CampoMoeda({ label, value, onChange, status }: CampoMoedaProps) {
  return (
    <TextInput
      label={label}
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
```

## CampoTexto
- Arquivo: `components/comuns/campo-texto.tsx`
- TextInput do Astryx ligado ao React Hook Form.

### `components/comuns/campo-texto.tsx`

```tsx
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
          status={fieldState.error ? { type: "error", message: fieldState.error.message ?? "Valor inválido." } : undefined}
        />
      )}
    />
  )
}
```

## ErroDoFormulario
- Arquivo: `components/auth/erro-do-formulario.tsx`
- Banner de erro geral de formulário.

### `components/auth/erro-do-formulario.tsx`

```tsx
import { Banner } from "@astryxdesign/core/Banner"

import { ErroApi } from "@/lib/http/cliente"

/** Aplica no RHF os erros de campo devolvidos pela API (422) e devolve o texto geral, se houver. */
export function mensagemGeralDoErro(erro: unknown, aplicarCampo: (campo: string, mensagem: string) => void): string {
  if (erro instanceof ErroApi) {
    if (erro.status === 422 && erro.details?.length) {
      for (const d of erro.details) aplicarCampo(d.campo, d.mensagem)
      return ""
    }
    return erro.message
  }
  return "Algo deu errado. Tente novamente."
}

export function BannerDeErro({ mensagem }: { mensagem: string }) {
  if (!mensagem) return null
  return <Banner status="error" title={mensagem} />
}
```

## Carregando
- Arquivo: `components/shell/carregando.tsx`
- Spinner de tela cheia usado como fallback de Suspense.

### `components/shell/carregando.tsx`

```tsx
import { Center } from "@astryxdesign/core/Center"
import { Spinner } from "@astryxdesign/core/Spinner"

export function Carregando() {
  return (
    <Center axis="both" minHeight="100dvh">
      <Spinner label="Carregando" size="lg" />
    </Center>
  )
}
```

