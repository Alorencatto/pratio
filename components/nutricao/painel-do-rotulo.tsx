"use client"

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
  return (
    <VStack gap={2}>
      <Heading level={2}>Rótulo nutricional</Heading>
      {prontidao.pronta ? <Text>A etiqueta de 80 mm pode ser baixada. Os valores continuam estimados e a revisão é do produtor.</Text> : <Text>A ficha pode ser baixada como prévia. A etiqueta fica bloqueada enquanto houver pendência.</Text>}
      {prontidao.bloqueios.map((item) => <Text key={item.codigo}>{item.mensagem}</Text>)}
      <Button label="Baixar ficha técnica" variant="secondary" onClick={() => window.open(`/api/v1/produtos/${produtoId}/ficha-pdf`, "_blank", "noopener")} />
      {prontidao.pronta ? <Button label="Baixar etiqueta de 80 mm" variant="primary" onClick={() => window.open(`/api/v1/produtos/${produtoId}/etiqueta-pdf`, "_blank", "noopener")} /> : null}
    </VStack>
  )
}
