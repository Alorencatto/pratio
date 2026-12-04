"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { HStack } from "@astryxdesign/core/HStack"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { PreviaNutricional } from "@/components/nutricao/previa-nutricional"
import type { Unidade } from "@/components/produtos/composicao"
import { ResumoNutricionalProduto, type CalculoNutricionalProduto, type ExplicacaoNutricional } from "@/components/produtos/resumo-nutricional-produto"

import type { ItemDaReceita } from "./custo-da-receita"

/** Etapa 3: resumo nutricional persistido e prévia opcional ao editar itens. */
export function SecaoNutricaoReceita({
  id,
  itens,
  rendimentoQtde,
  rendimentoUnidade,
  calculoNutricional,
  explicacao,
  pendente,
  rotuloContinuar,
  onContinuar,
}: {
  id: string
  itens: ItemDaReceita[]
  rendimentoQtde: number
  rendimentoUnidade: Unidade
  calculoNutricional?: CalculoNutricionalProduto | null
  explicacao?: ExplicacaoNutricional | null
  pendente: boolean
  rotuloContinuar?: string
  onContinuar?: () => void
}) {
  return (
    <VStack gap={3}>
      <ResumoNutricionalProduto calculo={calculoNutricional ?? null} explicacao={explicacao} />
      {!calculoNutricional ? (
        <Text type="supporting">
          {!itens.length
            ? "Adicione itens e salve nesta etapa para calcular a nutrição."
            : rendimentoUnidade === "UN"
              ? "O rendimento precisa estar em g, kg, ml ou l para calcular a nutrição."
              : "Salve os itens nesta etapa para gerar o cálculo nutricional."}
        </Text>
      ) : null}
      <Collapsible
        defaultIsOpen={false}
        chevronPosition="start"
        trigger={
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Text weight="semibold">Prévia ao editar itens</Text>
            <Badge label={pendente ? "há mudanças não salvas" : "opcional"} variant="neutral" />
            <Badge label="recolhido · mostrar" variant="neutral" />
          </HStack>
        }
      >
        <PreviaNutricional tipo="receita" id={id} itens={itens} rendimentoQtde={rendimentoQtde} rendimentoUnidade={rendimentoUnidade} />
      </Collapsible>
      {rotuloContinuar && onContinuar ? (
        <Button label={rotuloContinuar} variant="secondary" onClick={onContinuar} />
      ) : null}
    </VStack>
  )
}
