"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { UFS_BR } from "@/lib/domain/cliente"

export interface EnderecoFormulario {
  id?: string
  apelido: string
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  uf: string
  referencia: string
  padrao: boolean
}

const OPCOES_UF = UFS_BR.map((uf) => ({ value: uf, label: uf }))

export function EditorDeEnderecos({
  enderecos,
  onAdicionar,
  onAtualizar,
  onRemover,
}: {
  enderecos: EnderecoFormulario[]
  onAdicionar: () => void
  onAtualizar: (indice: number, campo: keyof EnderecoFormulario, valor: string | boolean) => void
  onRemover: (indice: number) => void
}) {
  return (
    <Card>
      <VStack gap={3}>
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <Heading level={2}>Endereços</Heading>
          <Button label="Adicionar endereço" variant="secondary" onClick={onAdicionar} />
        </HStack>

        {enderecos.length === 0 ? (
          <Text color="secondary">
            Nenhum endereço cadastrado. Adicione um endereço para agilizar entregas.
          </Text>
        ) : (
          enderecos.map((end, indice) => (
            <Card key={end.id ?? `novo-${indice}`}>
              <VStack gap={3}>
                <HStack gap={2} vAlign="center" hAlign="between" wrap="wrap">
                  <Heading level={3}>
                    Endereço {indice + 1}
                    {end.padrao ? " (Padrão)" : ""}
                  </Heading>
                  <HStack gap={2}>
                    <CheckboxInput
                      label="Endereço padrão"
                      value={end.padrao}
                      onChange={(v) => onAtualizar(indice, "padrao", v)}
                    />
                    <Button
                      label="Remover"
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemover(indice)}
                    />
                  </HStack>
                </HStack>

                <HStack gap={3} wrap="wrap">
                  <TextInput
                    label="Apelido"
                    placeholder="Casa, Trabalho…"
                    value={end.apelido}
                    onChange={(v) => onAtualizar(indice, "apelido", v)}
                  />
                  <TextInput
                    label="CEP"
                    placeholder="00000-000"
                    value={end.cep}
                    onChange={(v) => onAtualizar(indice, "cep", v)}
                  />
                </HStack>

                <HStack gap={3} wrap="wrap">
                  <TextInput
                    label="Logradouro"
                    value={end.logradouro}
                    onChange={(v) => onAtualizar(indice, "logradouro", v)}
                    isRequired
                  />
                  <TextInput
                    label="Número"
                    value={end.numero}
                    onChange={(v) => onAtualizar(indice, "numero", v)}
                  />
                  <TextInput
                    label="Complemento"
                    value={end.complemento}
                    onChange={(v) => onAtualizar(indice, "complemento", v)}
                  />
                </HStack>

                <HStack gap={3} wrap="wrap">
                  <TextInput
                    label="Bairro"
                    value={end.bairro}
                    onChange={(v) => onAtualizar(indice, "bairro", v)}
                    isRequired
                  />
                  <TextInput
                    label="Cidade"
                    value={end.cidade}
                    onChange={(v) => onAtualizar(indice, "cidade", v)}
                    isRequired
                  />
                  <Selector
                    label="UF"
                    value={end.uf}
                    onChange={(v) => v && onAtualizar(indice, "uf", v)}
                    options={OPCOES_UF}
                  />
                </HStack>

                <TextInput
                  label="Referência"
                  value={end.referencia}
                  onChange={(v) => onAtualizar(indice, "referencia", v)}
                />
              </VStack>
            </Card>
          ))
        )}
      </VStack>
    </Card>
  )
}
