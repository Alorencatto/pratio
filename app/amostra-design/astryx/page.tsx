import { fraunces } from "../fonte"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { pedidos, producao } from "../conteudo"
import "../amostra.css"

export const metadata = { robots: { index: false, follow: false } }

export default function AmostraAstryx() {
  return (
    <main id="escuro" className={`amostra-painel ${fraunces.variable}`}>
      <VStack gap={4}>
        <h1>Hoje</h1>
        <Text>Bom dia, Cozinha Demo</Text>
        <Banner status="warning" title="Precisa de você" description="1 pedido aguarda confirmação." collapsible={false} />
        <Card>
          <h2>Entregas de hoje</h2>
          <ul>
            {pedidos.map(({ nome, item, horario }) => (
              <li key={nome}><Text>{horario} · {nome} · {item}</Text></li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2>Produção</h2>
          <ul>
            {producao.map(({ nome, quantidade }) => (
              <li key={nome}><Text>{nome} · {quantidade}</Text></li>
            ))}
          </ul>
          <Button label="Ver produção" variant="primary" isDisabled />
          <p>2 itens no plano de hoje</p>
        </Card>
      </VStack>
    </main>
  )
}
