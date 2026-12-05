"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { formatarPercentual, formatarReais } from "@/lib/domain/rotulos"
import { ErroApi, postar } from "@/lib/http/cliente"
import type { DadosDoAlertaDeInflacao } from "@/lib/services/hoje"

type ProdutoAlerta = DadosDoAlertaDeInflacao["produtos"][number]
type Alerta = { id: string; criadoEm: string; dados: DadosDoAlertaDeInflacao }

type Confirmacao = {
  alertaId: string
  produto: ProdutoAlerta
  precoSugeridoCentavos: number
  diferiuDoSnapshot: boolean
}

type ResultadoRecalculo = { precoSugeridoCentavos: number }

const pontosPercentuais = (valor: number) =>
  `${new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(valor)} p.p.`

export function AlertasDeInflacao({ alertas }: { alertas: Alerta[] }) {
  const [visiveis, setVisiveis] = useState(alertas)
  const [atualizados, setAtualizados] = useState<Set<string>>(() => new Set())
  const [carregandoId, setCarregandoId] = useState<string | null>(null)
  const [erroPorProduto, setErroPorProduto] = useState<Record<string, string>>({})
  const [confirmacao, setConfirmacao] = useState<Confirmacao | null>(null)
  const [aplicando, setAplicando] = useState(false)

  async function abrirConfirmacao(alertaId: string, produto: ProdutoAlerta) {
    setErroPorProduto((atual) => {
      const proximo = { ...atual }
      delete proximo[produto.id]
      return proximo
    })
    setCarregandoId(produto.id)
    try {
      const resultado = await postar<ResultadoRecalculo>(`/api/v1/produtos/${produto.id}/recalcular`, {
        aplicarPrecoSugerido: false,
      })
      const sugerido = resultado.precoSugeridoCentavos
      const snapshot = produto.precoSugeridoCentavos
      setConfirmacao({
        alertaId,
        produto,
        precoSugeridoCentavos: sugerido,
        diferiuDoSnapshot: snapshot !== undefined && snapshot !== sugerido,
      })
    } catch (erro) {
      setErroPorProduto((atual) => ({
        ...atual,
        [produto.id]: erro instanceof ErroApi ? erro.message : "Não foi possível recalcular o preço sugerido.",
      }))
    } finally {
      setCarregandoId(null)
    }
  }

  async function confirmarAplicacao() {
    if (!confirmacao) return
    const { produto, precoSugeridoCentavos } = confirmacao
    setAplicando(true)
    try {
      const resultado = await postar<ResultadoRecalculo>(`/api/v1/produtos/${produto.id}/recalcular`, {
        aplicarPrecoSugerido: true,
      })
      setAtualizados((atuais) => new Set(atuais).add(produto.id))
      setConfirmacao(null)
      if (resultado.precoSugeridoCentavos !== precoSugeridoCentavos) {
        setErroPorProduto((atual) => ({
          ...atual,
          [produto.id]: `Preço aplicado: ${formatarReais(resultado.precoSugeridoCentavos)}.`,
        }))
      }
    } catch (erro) {
      setErroPorProduto((atual) => ({
        ...atual,
        [produto.id]: erro instanceof ErroApi ? erro.message : "Não foi possível aplicar o preço sugerido.",
      }))
      setConfirmacao(null)
    } finally {
      setAplicando(false)
    }
  }

  const descricaoConfirmacao = confirmacao
    ? [
        confirmacao.diferiuDoSnapshot
          ? `O custo mudou desde o alerta. Novo preço sugerido: ${formatarReais(confirmacao.precoSugeridoCentavos)}.`
          : `Aplicar o preço sugerido de ${formatarReais(confirmacao.precoSugeridoCentavos)} em “${confirmacao.produto.nome}”.`,
        confirmacao.produto.precoManual
          ? "Este preço foi definido manualmente e passará a seguir o sugerido."
          : null,
      ]
        .filter(Boolean)
        .join(" ")
    : ""

  return (
    <VStack gap={3}>
      <Heading level={2}>Aumentos no custo dos insumos</Heading>
      {visiveis.map((alerta) => (
        <VStack gap={2} key={alerta.id}>
          {alerta.dados.insumos.map((insumo) => (
            <Text key={insumo.insumoId}>
              {insumo.nome} subiu {formatarPercentual(insumo.percentual, 2)}.
            </Text>
          ))}
          {alerta.dados.produtos.length ? (
            alerta.dados.produtos.map((produto) => {
              const atualizado = atualizados.has(produto.id)
              const precoAtual = produto.precoAtualCentavos
              const precoSugerido = produto.precoSugeridoCentavos
              return (
                <VStack gap={2} key={produto.id}>
                  <Text>
                    {produto.nome}: lucro {formatarReais(produto.lucroAntesCentavos)} →{" "}
                    {formatarReais(produto.lucroDepoisCentavos)} ({formatarReais(produto.diferencaLucroCentavos)}),
                    margem {formatarPercentual(produto.margemAntesPercent)} →{" "}
                    {formatarPercentual(produto.margemDepoisPercent)} (
                    {pontosPercentuais(produto.diferencaMargemPontosPercentuais)}).
                  </Text>
                  {precoAtual !== undefined && precoSugerido !== undefined ? (
                    <Text color="secondary">
                      Preço atual {formatarReais(precoAtual)} → sugerido {formatarReais(precoSugerido)}
                      {produto.precoManual ? " · preço definido manualmente" : ""}
                    </Text>
                  ) : null}
                  {atualizado ? <Text>Preço atualizado.</Text> : null}
                  {erroPorProduto[produto.id] ? <Text>{erroPorProduto[produto.id]}</Text> : null}
                  <HStack gap={2} wrap="wrap">
                    {!atualizado ? (
                      <Button
                        label="Aplicar preço sugerido"
                        variant="primary"
                        size="sm"
                        isLoading={carregandoId === produto.id}
                        isDisabled={carregandoId !== null && carregandoId !== produto.id}
                        onClick={() => void abrirConfirmacao(alerta.id, produto)}
                      />
                    ) : null}
                    <Button label="Abrir ficha" variant="secondary" size="sm" href={`/produtos/${produto.id}`} />
                  </HStack>
                </VStack>
              )
            })
          ) : (
            <Text>Nenhum produto usa os insumos afetados.</Text>
          )}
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
      <ConfirmacaoDestrutiva
        aberta={confirmacao !== null}
        aoFechar={() => {
          if (!aplicando) setConfirmacao(null)
        }}
        titulo="Aplicar preço sugerido"
        descricao={descricaoConfirmacao}
        rotuloAcao="Aplicar preço"
        varianteAcao="primary"
        carregando={aplicando}
        aoConfirmar={confirmarAplicacao}
      />
    </VStack>
  )
}
