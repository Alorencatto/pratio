"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { ProgressBar } from "@astryxdesign/core/ProgressBar"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { paraDataDoBanco, type ISODateString } from "@/lib/domain/datas"
import type { CartaoDoQuadroDeProducao, ColunaDoQuadroDeProducao } from "@/lib/domain/producao-quadro"
import { formatarReais } from "@/lib/domain/rotulos"

const QUANTIDADE = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })
const DIA_CURTO = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  timeZone: "UTC",
})

function tituloDaColuna(data: ISODateString): string {
  const texto = DIA_CURTO.format(paraDataDoBanco(data)).replace(".", "")
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Quadro de produção por dia (RF-502/RF-505, #145): uma coluna por data, hoje em destaque e dias sem pedido como "Livre". */
export function QuadroPorDia({
  colunas,
  onSelecionarCartao,
}: {
  colunas: ColunaDoQuadroDeProducao[]
  onSelecionarCartao: (cartao: CartaoDoQuadroDeProducao) => void
}) {
  return (
    <section className="pratio-producao-quadro" aria-label="Quadro de produção por dia">
      {colunas.map((coluna) => (
        <Card
          key={coluna.data}
          variant={coluna.ehHoje ? "blue" : "muted"}
          padding={3}
          height="100%"
        >
          <VStack gap={3}>
            <HStack gap={2} vAlign="center" wrap="wrap">
              <StackItem size="fill">
                <Heading level={3}>{tituloDaColuna(coluna.data)}</Heading>
              </StackItem>
              {coluna.ehHoje ? <Badge label="Hoje" variant="info" /> : null}
            </HStack>

            {coluna.ehLivre ? (
              <Text color="secondary">Livre</Text>
            ) : (
              <VStack gap={2}>
                <Text color="secondary">
                  {coluna.totalUnidades === 1 ? "1 unidade" : `${QUANTIDADE.format(coluna.totalUnidades)} unidades`}
                </Text>
                {coluna.cartoes.map((cartao) => (
                  <Card key={`${cartao.data}-${cartao.produtoId}`} variant="default" padding={3}>
                    <VStack gap={2}>
                      <HStack gap={2} vAlign="center">
                        <StackItem size="fill">
                          <Text weight="semibold">{cartao.nome}</Text>
                        </StackItem>
                        <Badge label={`${QUANTIDADE.format(cartao.quantidadePlanejada)} un`} variant="neutral" />
                      </HStack>

                      <ProgressBar
                        label={cartao.textoProgresso}
                        value={Math.min(cartao.quantidadeConcluida, cartao.quantidadePlanejada)}
                        max={Math.max(1, cartao.quantidadePlanejada)}
                        variant={cartao.quantidadeConcluida >= cartao.quantidadePlanejada ? "success" : "accent"}
                      />

                      {cartao.custoEstimadoCentavos !== undefined ? (
                        <Text color="secondary">{formatarReais(cartao.custoEstimadoCentavos)}</Text>
                      ) : null}

                      <Button
                        label={`Ver detalhes de ${cartao.nome}`}
                        variant="ghost"
                        size="sm"
                        width="100%"
                        onClick={() => onSelecionarCartao(cartao)}
                      />
                    </VStack>
                  </Card>
                ))}
              </VStack>
            )}
          </VStack>
        </Card>
      ))}
    </section>
  )
}
