"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

/** Lista ordenável dos ingredientes do rótulo (RF-212), no lugar de um único campo com vírgulas. */
export function ListaOrdenavelDeIngredientes({
  itens,
  onChange,
  isDisabled,
  erro,
}: {
  itens: string[]
  onChange: (itens: string[]) => void
  isDisabled?: boolean
  erro?: string
}) {
  const [novo, setNovo] = useState("")

  function adicionar() {
    const nome = novo.trim()
    if (!nome) return
    onChange([...itens, nome])
    setNovo("")
  }

  function mover(indice: number, delta: number) {
    const destino = indice + delta
    if (destino < 0 || destino >= itens.length) return
    const proxima = [...itens]
    const [item] = proxima.splice(indice, 1)
    proxima.splice(destino, 0, item!)
    onChange(proxima)
  }

  return (
    <VStack gap={2}>
      <Text weight="semibold">Ingredientes do rótulo</Text>
      <Text type="supporting">Ordem da lista é a ordem impressa. Use as setas para reordenar.</Text>
      {itens.length ? (
        <VStack gap={1}>
          {itens.map((item, indice) => (
            <HStack key={`${item}-${indice}`} gap={2} vAlign="center" wrap="wrap">
              <Text>{indice + 1}. {item}</Text>
              <Button label={`Subir ${item}`} variant="ghost" size="sm" isDisabled={isDisabled || indice === 0} onClick={() => mover(indice, -1)} />
              <Button label={`Descer ${item}`} variant="ghost" size="sm" isDisabled={isDisabled || indice === itens.length - 1} onClick={() => mover(indice, 1)} />
              <Button label={`Remover ${item}`} variant="ghost" size="sm" isDisabled={isDisabled} onClick={() => onChange(itens.filter((_, i) => i !== indice))} />
            </HStack>
          ))}
        </VStack>
      ) : (
        <Text type="supporting" color={erro ? undefined : "secondary"}>{erro || "Nenhum ingrediente ainda."}</Text>
      )}
      {erro && itens.length ? <Text>{erro}</Text> : null}
      <HStack gap={2} vAlign="end" wrap="wrap">
        <TextInput label="Novo ingrediente" value={novo} onChange={setNovo} isDisabled={isDisabled} />
        <Button label="Adicionar" variant="secondary" isDisabled={isDisabled || !novo.trim()} onClick={adicionar} />
      </HStack>
    </VStack>
  )
}
