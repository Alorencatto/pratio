"use client"

import { CamposDoLote } from "@/components/estoque/campos-do-lote"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import type { UnidadeDeEntrada } from "@/lib/domain/conversao-unidades"
import {
  UNIDADES_DA_NOTA,
  type InsumoDaRevisao,
  type LinhaRevisao,
} from "./revisao-da-nota"

export function LinhaDaRevisaoDaNota({
  linha,
  insumos,
  ocupado,
  aoAlterar,
  aoVincular,
  aoRemover,
}: {
  linha: LinhaRevisao
  insumos: InsumoDaRevisao[]
  ocupado: boolean
  aoAlterar: (parcial: Partial<LinhaRevisao>) => void
  aoVincular: (insumoId: string) => void
  aoRemover: () => void
}) {
  const insumo = insumos.find((item) => item.id === linha.insumoId)
  const rotuloQuantidade = linha.modo === "existente" && insumo
    ? `Quantidade (${insumo.unidadeBase.toLowerCase()})`
    : `Quantidade na base (${linha.unidadeEntrada === "KG" || linha.unidadeEntrada === "G" ? "g" : linha.unidadeEntrada === "L" || linha.unidadeEntrada === "ML" ? "ml" : "un"})`

  return (
    <VStack gap={2}>
      <Heading level={3}>
        {linha.descricao}
        {linha.confianca ? ` · confiança ${linha.confianca.toLowerCase()}` : ""}
      </Heading>
      <Selector
        label={`Destino de ${linha.descricao}`}
        value={linha.modo}
        onChange={(valor) => {
          if (valor === "novo") aoAlterar({ modo: "novo", insumoId: "", atualizaCusto: true })
          else aoAlterar({ modo: "existente" })
        }}
        options={[
          { value: "existente", label: "Vincular a insumo existente" },
          { value: "novo", label: "Criar insumo novo" },
        ]}
        isDisabled={ocupado}
      />
      {linha.modo === "existente" ? (
        <AutocompleteDeReferencia
          label={`Insumo para ${linha.descricao}`}
          value={linha.insumoId}
          onChange={(valor) => valor && aoVincular(valor)}
          isDisabled={ocupado}
          emptySearchText="Nenhum insumo ativo com esse nome."
          options={insumos.map((item) => ({ value: item.id, label: item.nome }))}
        />
      ) : (
        <HStack gap={3} wrap="wrap" vAlign="end">
          <TextInput
            label="Nome do novo insumo"
            value={linha.nomeNovo}
            onChange={(nomeNovo) => aoAlterar({ nomeNovo })}
            isDisabled={ocupado}
          />
          <Selector
            label="Unidade da embalagem"
            value={linha.unidadeEntrada}
            onChange={(valor) => valor && aoAlterar({ unidadeEntrada: valor as UnidadeDeEntrada })}
            options={UNIDADES_DA_NOTA}
            isDisabled={ocupado}
          />
          <TextInput
            label="Quantidade da embalagem"
            value={linha.embalagemQuantidade}
            onChange={(embalagemQuantidade) => aoAlterar({ embalagemQuantidade })}
            isDisabled={ocupado}
          />
          <TextInput
            label="Preço da embalagem (R$)"
            value={linha.embalagemPreco}
            onChange={(embalagemPreco) => aoAlterar({ embalagemPreco })}
            isDisabled={ocupado}
          />
        </HStack>
      )}
      <HStack gap={3} wrap="wrap" vAlign="end">
        <TextInput
          label={rotuloQuantidade}
          value={linha.quantidade}
          onChange={(quantidade) => aoAlterar({ quantidade })}
          isDisabled={ocupado}
        />
        <TextInput
          label="Total da linha (R$)"
          value={linha.valor}
          onChange={(valor) => aoAlterar({ valor })}
          isDisabled={ocupado}
        />
        <CamposDoLote dados={linha} item={linha.descricao} ocupado={ocupado} aoAlterar={aoAlterar} />
        <Switch
          label={`Atualizar custo de ${linha.descricao}`}
          value={linha.atualizaCusto}
          isDisabled={ocupado}
          onChange={(atualizaCusto) => aoAlterar({ atualizaCusto })}
        />
        <Button label="Remover linha" variant="secondary" isDisabled={ocupado} onClick={aoRemover} />
      </HStack>
    </VStack>
  )
}
