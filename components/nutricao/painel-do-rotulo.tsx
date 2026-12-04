"use client"

import { TextInput } from "@astryxdesign/core/TextInput"
import { useState } from "react"

import { MENSAGEM_QUANTIDADE_ETIQUETAS, quantidadeDeEtiquetas } from "@/lib/domain/quantidade-etiquetas"

import { Button } from "@astryxdesign/core/Button"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

export function PainelDoRotulo({
  produtoId,
  prontidao,
}: {
  produtoId: string
  prontidao: { pronta: boolean; bloqueios: Array<{ codigo: string; mensagem: string }> }
}) {
  const [valor, setValor] = useState("1")
  const quantidade = quantidadeDeEtiquetas(valor)
  function abrirEtiquetas(formato: "colorida" | "termica") {
    if (quantidade === null) return
    window.open(`/api/v1/produtos/${produtoId}/etiqueta-pdf?formato=${formato}&quantidade=${quantidade}`, "_blank", "noopener")
  }
  return (
    <VStack gap={2}>
      <Heading level={2}>Rótulo nutricional</Heading>
      {prontidao.pronta ? <Text>A etiqueta de 80 mm está disponível em PDF. Os valores continuam estimados e a revisão é do produtor.</Text> : <Text>A ficha pode ser baixada como prévia. A etiqueta fica bloqueada enquanto houver pendência.</Text>}
      {prontidao.bloqueios.map((item) => <Text key={item.codigo}>{item.mensagem}</Text>)}
      <Button label="Baixar ficha técnica" variant="secondary" onClick={() => window.open(`/api/v1/produtos/${produtoId}/ficha-pdf`, "_blank", "noopener")} />
      {prontidao.pronta ? <>
        <TextInput
          label="Quantidade de etiquetas"
          value={valor}
          onChange={setValor}
          inputMode="numeric"
          description="O PDF terá uma etiqueta de 80 mm por página."
          status={quantidade === null ? { type: "error", message: MENSAGEM_QUANTIDADE_ETIQUETAS } : undefined}
        />
        <Button label="Abrir PDF colorido (80 mm)" variant="primary" isDisabled={quantidade === null} onClick={() => abrirEtiquetas("colorida")} />
        <Button label="Abrir PDF térmico (80 mm)" variant="secondary" isDisabled={quantidade === null} onClick={() => abrirEtiquetas("termica")} />
      </> : null}
    </VStack>
  )
}
