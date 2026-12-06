"use client"

import { useState } from "react"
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

import { AcaoModoFoco } from "./acao-modo-foco"
import { MarcacaoProduzido } from "./marcacao-produzido"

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

function textoDaMarcacao(quantidade: number, planejada: number): string {
  return `${quantidade} de ${planejada} unidades marcadas como produzidas`
}

/**
 * Quadro de produção por dia (RF-502/RF-505, #145).
 * Com RF-509 (sem Estoque), cada cartão pode marcar a quantidade produzida.
 */
export function QuadroPorDia({
  colunas: colunasIniciais,
  podeMarcar = false,
  incluirPendentes = false,
  onSelecionarCartao,
}: {
  colunas: ColunaDoQuadroDeProducao[]
  podeMarcar?: boolean
  incluirPendentes?: boolean
  onSelecionarCartao: (cartao: CartaoDoQuadroDeProducao) => void
}) {
  const [colunas, setColunas] = useState(colunasIniciais)
  const [base, setBase] = useState(colunasIniciais)
  if (colunasIniciais !== base) {
    setBase(colunasIniciais)
    setColunas(colunasIniciais)
  }

  function aoMarcar(data: ISODateString, produtoId: string, quantidade: number) {
    setColunas((atuais) =>
      atuais.map((coluna) => {
        if (coluna.data !== data) return coluna
        return {
          ...coluna,
          cartoes: coluna.cartoes.map((cartao) => {
            if (cartao.produtoId !== produtoId) return cartao
            return {
              ...cartao,
              quantidadeConcluida: quantidade,
              fonteProgresso: "marcacao",
              textoProgresso: textoDaMarcacao(quantidade, cartao.quantidadePlanejada),
              divergente: false,
            }
          }),
        }
      }),
    )
  }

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
              {!coluna.ehLivre ? (
                <AcaoModoFoco
                  data={coluna.data}
                  incluirPendentes={incluirPendentes}
                  variant="ghost"
                />
              ) : null}
            </HStack>

            {coluna.ehLivre ? (
              <Text color="secondary">Livre</Text>
            ) : (
              <VStack gap={2}>
                <Text color="secondary">
                  {coluna.totalUnidades === 1
                    ? "1 unidade"
                    : `${QUANTIDADE.format(coluna.totalUnidades)} unidades`}
                </Text>
                {coluna.cartoes.map((cartao) => (
                  <Card key={`${cartao.data}-${cartao.produtoId}`} variant="default" padding={3}>
                    <VStack gap={2}>
                      <HStack gap={2} vAlign="center">
                        <StackItem size="fill">
                          <Text weight="semibold">{cartao.nome}</Text>
                        </StackItem>
                        <Badge
                          label={`${QUANTIDADE.format(cartao.quantidadePlanejada)} un`}
                          variant="neutral"
                        />
                      </HStack>

                      <ProgressBar
                        label={cartao.textoProgresso}
                        value={Math.min(cartao.quantidadeConcluida, cartao.quantidadePlanejada)}
                        max={Math.max(1, cartao.quantidadePlanejada)}
                        variant={
                          cartao.quantidadeConcluida >= cartao.quantidadePlanejada ? "success" : "accent"
                        }
                      />

                      {cartao.custoEstimadoCentavos !== undefined ? (
                        <Text color="secondary">{formatarReais(cartao.custoEstimadoCentavos)}</Text>
                      ) : null}

                      {podeMarcar ? (
                        <MarcacaoProduzido
                          data={cartao.data}
                          produtoId={cartao.produtoId}
                          nome={cartao.nome}
                          quantidadePlanejada={cartao.quantidadePlanejada}
                          quantidadeInicial={
                            cartao.fonteProgresso === "marcacao" ? cartao.quantidadeConcluida : 0
                          }
                          onAtualizado={(quantidade) =>
                            aoMarcar(cartao.data, cartao.produtoId, quantidade)
                          }
                        />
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
