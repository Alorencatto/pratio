import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ISODateString } from "@/lib/domain/datas"
import { resumoDoDia, saudacaoDoHorario } from "@/lib/domain/hoje-resumo"
import { dataAmigavel } from "@/lib/domain/rotulos"
import type { PainelDeHoje } from "@/lib/services/hoje"

import { AcoesRapidasDeHoje } from "./acoes-rapidas-de-hoje"
import { CartoesDeHoje } from "./cartoes-de-hoje"
import { GraficoProximosDias } from "./grafico-proximos-dias"
import { PrecisaDeVoce } from "./precisa-de-voce"
import { SecaoFinanceira } from "./secao-financeira"
import { SecaoDeCompras, SecaoDeProducao } from "./secao-de-producao"
import { SecaoDeEntregas } from "./secoes-de-pedidos"
import { SeletorDeData } from "./seletor-de-data"

type LoteAlerta = {
  id: string
  nome: string
  codigo: string
  validade: string | null
  alerta: string | null
  insumoId: string | null
  produtoId: string | null
}

const PAPEIS_QUE_CRIAM_PEDIDO = ["DONO", "GERENTE", "ATENDENTE"] as const

/**
 * Painel "Hoje" (RF-501): saudação, KPIs, "Precisa de você" e demais seções.
 * Desktop em duas colunas a partir de 1024 px (ADR 0067); celular em uma coluna.
 * O servidor já entregou só o que o papel pode ver (D50); aqui nada é filtrado por esconder.
 */
export function PainelDeHojeTela({
  painel,
  hoje,
  nomeUsuario,
  timezone,
  lotes = [],
}: {
  painel: PainelDeHoje
  hoje: ISODateString
  nomeUsuario: string
  timezone: string
  lotes?: LoteAlerta[]
}) {
  const { producao, financeiro } = painel
  const entregador = painel.papel === "ENTREGADOR"
  const podeCriarPedido = (PAPEIS_QUE_CRIAM_PEDIDO as readonly string[]).includes(painel.papel)
  const vazio = painel.totalDePedidos === 0 && painel.exigemAcao.length === 0
  const pendentes = painel.porStatus.PENDENTE ?? 0
  const frase = entregador
    ? "Entregas do dia."
    : resumoDoDia({
        totalDePedidos: painel.totalDePedidos,
        pendentes,
        entregas: painel.entregas.length,
        primeiraJanelaInicio: painel.entregas.find((pedido) => pedido.janelaInicio)?.janelaInicio,
        aReceberCentavos: financeiro?.aReceberCentavos,
      })

  return (
    <VStack gap={5}>
      <HStack gap={3} vAlign="end" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={1}>
            <Heading level={1}>{saudacaoDoHorario(timezone, nomeUsuario)}</Heading>
            <Text color="secondary">
              {dataAmigavel(painel.data, hoje)} · {frase}
            </Text>
          </VStack>
        </StackItem>
        <SeletorDeData data={painel.data} hoje={hoje} />
      </HStack>

      {entregador ? null : (
        <AcoesRapidasDeHoje
          papel={painel.papel}
          data={painel.data}
          temProducao={Boolean(producao)}
          temProdutosParaComprar={Boolean(producao && producao.produtos.length > 0)}
          temFinanceiro={Boolean(financeiro)}
          temNutricao={painel.pendenciasNutricionais !== undefined && painel.pendenciasNutricionais !== null}
        />
      )}

      {entregador ? null : <CartoesDeHoje painel={painel} />}

      <section className="pratio-hoje-corpo" aria-label="Resumo operacional do dia">
        {entregador ? null : (
          <PrecisaDeVoce
            pedidos={painel.exigemAcao}
            nutricao={painel.pendenciasNutricionais}
            alertasInflacao={painel.alertasInflacao}
            lotes={lotes}
            divergenciasEstoque={painel.divergenciasEstoque}
            hoje={hoje}
          />
        )}

        <VStack gap={5} className="pratio-hoje-principal">
          {vazio && !entregador ? (
            <EmptyState
              title="Nenhum pedido nesta data"
              description="Crie o primeiro pedido do dia para preencher produção, entregas e cobrança."
              actions={
                podeCriarPedido ? (
                  <Button label="Novo pedido" href="/pedidos/novo" variant="primary" size="lg" />
                ) : undefined
              }
            />
          ) : null}
          {!vazio && producao ? <SecaoDeProducao producao={producao} data={painel.data} /> : null}
          {!vazio && producao ? <SecaoDeCompras producao={producao} /> : null}
          {producao ? (
            <GraficoProximosDias
              hoje={hoje}
              previsao={painel.previsaoProducao?.map(({ data, producao: dia }) => ({
                data,
                unidades: dia.unidades,
              }))}
            />
          ) : null}
          <SecaoDeEntregas
            pedidos={painel.entregas}
            titulo={entregador ? "Entregas" : "Entregas e retiradas"}
          />
          {!vazio && financeiro ? <SecaoFinanceira financeiro={financeiro} /> : null}
        </VStack>
      </section>
    </VStack>
  )
}
