"use client"

import { Button } from "@astryxdesign/core/Button"
import { Grid } from "@astryxdesign/core/Grid"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Controller, type Control } from "react-hook-form"

import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { UNIDADES_DE_ENTRADA, type UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import type { DadosInsumo } from "@/lib/schemas/insumo"

export interface CategoriaDeInsumo {
  id: string
  nome: string
}

const ROTULO_DA_UNIDADE: Record<UnidadeDeEntrada, string> = { G: "g", KG: "kg", ML: "ml", L: "L", UN: "un" }

const OPCOES_DE_TIPO = [
  { value: "INGREDIENTE", label: "Ingrediente" },
  { value: "EMBALAGEM", label: "Embalagem" },
  { value: "OUTRO", label: "Outro" },
]

const OPCOES_DE_UNIDADE = UNIDADES_DE_ENTRADA.map((u) => ({ value: u, label: ROTULO_DA_UNIDADE[u] }))

type StatusDoCampo = (campo: keyof DadosInsumo) => { type: "error"; message: string } | undefined

interface CamposComuns {
  control: Control<DadosInsumo>
  statusDe: StatusDoCampo
}

/** Aba Cadastro: nome, tipo, categoria e criação rápida de categoria. */
export function CamposCadastroInsumo({
  control,
  statusDe,
  categorias,
  novaCategoria,
  erroCategoria,
  aoAbrirNovaCategoria,
  aoMudarNovaCategoria,
  aoCriarCategoria,
  aoCancelarCategoria,
}: CamposComuns & {
  categorias: CategoriaDeInsumo[]
  novaCategoria: string | null
  erroCategoria: string
  aoAbrirNovaCategoria: () => void
  aoMudarNovaCategoria: (valor: string) => void
  aoCriarCategoria: () => void
  aoCancelarCategoria: () => void
}) {
  return (
    <>
      <Controller
        control={control}
        name="nome"
        render={({ field }) => (
          <TextInput label="Nome do insumo" value={field.value} onChange={field.onChange} onBlur={field.onBlur} status={statusDe("nome")} />
        )}
      />

      <Grid columns={{ minWidth: 240 }} gap={4}>
        <Controller
          control={control}
          name="tipo"
          render={({ field }) => (
            <Selector label="Tipo" value={field.value} options={OPCOES_DE_TIPO} onChange={(v) => field.onChange(v ?? field.value)} status={statusDe("tipo")} />
          )}
        />
        <Controller
          control={control}
          name="categoriaId"
          render={({ field }) => (
            <Selector
              label="Categoria"
              placeholder="Sem categoria"
              hasClear
              value={field.value}
              options={categorias.map((c) => ({ value: c.id, label: c.nome }))}
              onChange={field.onChange}
              status={statusDe("categoriaId")}
            />
          )}
        />
      </Grid>

      {novaCategoria === null ? (
        <HStack>
          <Button label="Nova categoria" variant="ghost" onClick={aoAbrirNovaCategoria} />
        </HStack>
      ) : (
        <HStack gap={3} vAlign="end">
          <TextInput
            label="Nome da categoria"
            value={novaCategoria}
            onChange={aoMudarNovaCategoria}
            status={erroCategoria ? { type: "error", message: erroCategoria } : undefined}
          />
          <Button label="Criar categoria" variant="secondary" onClick={aoCriarCategoria} />
          <Button label="Cancelar" variant="ghost" onClick={aoCancelarCategoria} />
        </HStack>
      )}
    </>
  )
}

/** Aba Embalagem e custo: quantidade, unidade, preço e prévia do custo. */
export function CamposEmbalagemInsumo({
  control,
  statusDe,
  custoPrevisto,
}: CamposComuns & { custoPrevisto: string | null }) {
  return (
    <>
      <Heading level={2}>Embalagem e preço</Heading>
      <Controller control={control} name="exigeValidade" render={({ field }) => (
        <CheckboxInput label="Exigir validade no estoque" value={field.value ?? false} onChange={field.onChange} />
      )} />
      <Grid columns={{ minWidth: 240 }} gap={4}>
        <Controller
          control={control}
          name="embalagemQuantidade"
          render={({ field }) => (
            <NumberInput
              label="Quantidade na embalagem"
              value={field.value || null}
              onChange={field.onChange}
              min={0}
              status={statusDe("embalagemQuantidade")}
            />
          )}
        />
        <Controller
          control={control}
          name="unidadeEntrada"
          render={({ field }) => (
            <Selector label="Unidade da embalagem" value={field.value} options={OPCOES_DE_UNIDADE} onChange={(v) => field.onChange(v ?? field.value)} status={statusDe("unidadeEntrada")} />
          )}
        />
      </Grid>
      <Controller
        control={control}
        name="embalagemPrecoCentavos"
        render={({ field }) => (
          <CampoMoeda label="Preço da embalagem" value={field.value} onChange={field.onChange} status={statusDe("embalagemPrecoCentavos")} />
        )}
      />
      <Text type="supporting">
        {custoPrevisto ? `Custo calculado: ${custoPrevisto}` : "Informe a quantidade e o preço para ver o custo."}
      </Text>
    </>
  )
}

/** Aba Perdas e preparo: fatores e ativo. */
export function CamposPreparoInsumo({ control, statusDe }: CamposComuns) {
  return (
    <>
      <Heading level={2}>Perdas e preparo</Heading>
      <Grid columns={{ minWidth: 240 }} gap={4}>
        <Controller
          control={control}
          name="fatorCorrecao"
          render={({ field }) => (
            <NumberInput
              label="Fator de correção"
              description="1 quando não há perda. Ex.: 1,25 se é preciso comprar 25% a mais para ter o peso limpo."
              value={field.value}
              onChange={field.onChange}
              min={1}
              status={statusDe("fatorCorrecao")}
            />
          )}
        />
        <Controller
          control={control}
          name="fatorCoccao"
          render={({ field }) => (
            <NumberInput
              label="Fator de cocção"
              description="1 quando o peso não muda no preparo. Ex.: 0,8 se perde 20% no cozimento."
              value={field.value}
              onChange={field.onChange}
              min={0.01}
              status={statusDe("fatorCoccao")}
            />
          )}
        />
      </Grid>

      <Controller
        control={control}
        name="ativo"
        render={({ field }) => (
          <Switch
            label="Insumo ativo"
            description="Insumos inativos saem das listas, mas continuam no histórico das receitas."
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
    </>
  )
}
