import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { obterMetricasDoProduto } from "@/lib/services/plataforma/metricas-do-produto"

const percentual = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 })

function proporcao(parte: number, total: number) {
  return total ? percentual.format(parte / total) : "Sem dados"
}

export function MetricasDoProduto({ dados }: { dados: Awaited<ReturnType<typeof obterMetricasDoProduto>> }) {
  const indicadores = [
    { nome: "Ativação em 7 dias", valor: proporcao(dados.ativados, dados.elegiveisAtivacao), base: `${dados.ativados} de ${dados.elegiveisAtivacao} negócios observados` },
    { nome: "Tempo até o primeiro cardápio", valor: dados.medianaMinutosAteCardapio === null ? "Sem dados" : `${Math.round(dados.medianaMinutosAteCardapio).toLocaleString("pt-BR")} min`, base: "Mediana dos negócios que publicaram" },
    { nome: "Retenção na semana 4", valor: proporcao(dados.retidos, dados.elegiveisRetencao), base: `${dados.retidos} de ${dados.elegiveisRetencao} negócios observados` },
    { nome: "Produtos ativos com custo", valor: proporcao(dados.produtosComCusto, dados.produtosAtivos), base: `${dados.produtosComCusto} de ${dados.produtosAtivos} produtos ativos` },
  ]
  return <VStack gap={3}>
    <Heading level={2}>Métricas do produto</Heading>
    <HStack gap={2} wrap="wrap">
      {indicadores.map(({ nome, valor, base }) => <Card key={nome}><VStack gap={1}>
        <Text>{nome}</Text>
        <Text weight="bold">{valor}</Text>
        <Text color="secondary">{base}</Text>
      </VStack></Card>)}
    </HStack>
  </VStack>
}
