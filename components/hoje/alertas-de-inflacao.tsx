"use client"
import { Button } from "@astryxdesign/core/Button"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { postar } from "@/lib/http/cliente"
import type { DadosDoAlertaDeInflacao } from "@/lib/services/hoje"

type Alerta = { id: string; criadoEm: string; dados: DadosDoAlertaDeInflacao }

const reais = (valor: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor / 100)

export function AlertasDeInflacao({ alertas }: { alertas: Alerta[] }) {
  const [visiveis, setVisiveis] = useState(alertas)
  return (
    <VStack gap={3}>
      <Heading level={2}>Aumentos no custo dos insumos</Heading>
      {visiveis.map((alerta) => (
        <VStack gap={2} key={alerta.id}>
          {alerta.dados.insumos.map((insumo) => (
            <Text key={insumo.insumoId}>{insumo.nome} subiu {insumo.percentual}%.</Text>
          ))}
          {alerta.dados.produtos.length ? alerta.dados.produtos.map((produto) => (
            <Text key={produto.id}>
              {produto.nome}: lucro {reais(produto.lucroAntesCentavos)} → {reais(produto.lucroDepoisCentavos)} ({reais(produto.diferencaLucroCentavos)}), margem {produto.margemAntesPercent.toFixed(1)}% → {produto.margemDepoisPercent.toFixed(1)}% ({produto.diferencaMargemPontosPercentuais.toFixed(1)} p.p.).
            </Text>
          )) : <Text>Nenhum produto usa os insumos afetados.</Text>}
          <Button
            label="Dispensar alerta"
            variant="secondary"
            onClick={async () => {
              await postar(`/api/v1/alertas-inflacao/${alerta.id}/dispensar`, {})
              setVisiveis((atuais) => atuais.filter((item) => item.id !== alerta.id))
            }}
          />
        </VStack>
      ))}
    </VStack>
  )
}
