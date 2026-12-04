import { Divider } from "@astryxdesign/core/Divider"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { ReactNode } from "react"

import { LinhaDeValor } from "@/components/comuns/linha-de-valor"
import { formatarReais } from "@/lib/domain/rotulos"

import { custoPorUnidadeDeVenda, rendimentoLegivel, type EstimativaDeCusto } from "./custo-da-receita"

/** Passo 3: custo da receita ao vivo, ao lado dos itens, com Salvar sempre à vista no desktop (ADR 0038). */
export function ResumoDaReceita({
  estimativa,
  quantidadeDeItens,
  podeVerCusto,
  acoes,
}: {
  estimativa: EstimativaDeCusto | null
  quantidadeDeItens: number
  podeVerCusto: boolean
  acoes: ReactNode
}) {
  const porUnidade = estimativa ? custoPorUnidadeDeVenda(estimativa) : null
  return (
    <>
      <Heading level={2}>3. Custo</Heading>
      <VStack gap={1} aria-live="polite">
        {estimativa?.itens.map((item, indice) => (
          <LinhaDeValor
            key={`${item.chave}-${indice}`}
            rotulo={item.nome}
            valor={formatarReais(Math.round(item.custoCentavos))}
          />
        ))}
        {estimativa?.itens.length ? <Divider /> : null}
        <LinhaDeValor rotulo="Custo total" valor={estimativa ? formatarReais(Math.round(estimativa.custoTotalCentavos)) : "—"} destaque />
        <LinhaDeValor rotulo="Rendimento útil" valor={estimativa ? rendimentoLegivel(estimativa) : "—"} />
        <LinhaDeValor rotulo={porUnidade?.rotulo ?? "Custo por unidade"} valor={porUnidade ? formatarReais(Math.round(porUnidade.centavos)) : "—"} />
        <LinhaDeValor rotulo="Itens" valor={String(quantidadeDeItens)} />
      </VStack>
      {!estimativa ? (
        <Text size="sm" color="secondary">
          {!podeVerCusto
            ? "Seu acesso não mostra custos. O custo é calculado ao salvar."
            : quantidadeDeItens
              ? "Complete quantidade e unidade dos itens e o rendimento para ver o custo."
              : "Adicione itens para ver o custo."}
        </Text>
      ) : (
        <Text size="sm" color="secondary">Estimativa com os preços atuais dos insumos. O valor gravado é recalculado ao salvar.</Text>
      )}
      <Divider />
      {acoes}
    </>
  )
}
