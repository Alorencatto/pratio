"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { formatarQuantidade, type Unidade } from "@/components/produtos/composicao"
import { formatarPeso } from "@/lib/domain/formatacao"

import { type ItemDaReceita } from "./custo-da-receita"
import { ItensDaReceita, type InsumoDaReceita, type SubReceitaDaLista } from "./itens-da-receita"

const UNIDADES: Unidade[] = ["G", "KG", "ML", "L", "UN"]

interface RendimentoSugerido {
  rendimentoQtde: number
  rendimentoUnidade: Unidade
}

/** Etapa 2: itens da receita, rendimento derivado e salvar para continuar. */
export function SecaoTrabalhoReceita({
  insumos,
  subReceitas,
  itens,
  rendimentoQtde,
  rendimentoUnidade,
  perdaPercent,
  rendimentoSugerido,
  rendimentoDesatualizado,
  erros,
  salvandoEtapa,
  statusEtapa,
  temId,
  pendente,
  rotuloSalvarEContinuar,
  onChangeItens,
  onChangeRendimento,
  onAplicarRendimentoSugerido,
  onSalvarItensEContinuar,
}: {
  insumos: InsumoDaReceita[]
  subReceitas: SubReceitaDaLista[]
  itens: ItemDaReceita[]
  rendimentoQtde: number
  rendimentoUnidade: Unidade
  perdaPercent: number
  rendimentoSugerido: RendimentoSugerido | null
  rendimentoDesatualizado: boolean
  erros: ErroDeCampo[]
  salvandoEtapa: boolean
  statusEtapa: string
  temId: boolean
  pendente: boolean
  rotuloSalvarEContinuar: string
  onChangeItens: (itens: ItemDaReceita[]) => void
  onChangeRendimento: (parcial: Partial<{ rendimentoQtde: number; rendimentoUnidade: Unidade; perdaPercent: number }>) => void
  onAplicarRendimentoSugerido: () => void
  onSalvarItensEContinuar: () => void
}) {
  return (
    <VStack gap={3}>
      <ItensDaReceita insumos={insumos} subReceitas={subReceitas} itens={itens} onChange={onChangeItens} erros={erros} />
      <Heading level={2}>Rendimento</Heading>
      <Text type="supporting">
        {rendimentoSugerido
          ? "Calculado pelo peso pronto dos itens (FC/FCoc conforme a coluna Bruta)."
          : itens.length
            ? "Não foi possível somar automaticamente. Informe o rendimento."
            : "Adicione os itens para calcular o rendimento."}
      </Text>
      <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-4">
        <NumberInput
          id={idDoCampo("rendimentoQtde")}
          label="Rendimento"
          formatValue={formatarQuantidade}
          value={rendimentoQtde}
          onChange={(valor) => onChangeRendimento({ rendimentoQtde: valor ?? 0 })}
          status={
            statusDoCampo(erros, "rendimentoQtde") ??
            (!(rendimentoQtde > 0) ? { type: "error", message: "Informe um rendimento maior que zero." } : undefined)
          }
        />
        <Selector
          label="Unidade do rendimento"
          value={rendimentoUnidade}
          onChange={(v) => v && onChangeRendimento({ rendimentoUnidade: v as Unidade })}
          options={UNIDADES.map((v) => ({ value: v, label: v }))}
        />
        <NumberInput
          id={idDoCampo("perdaPercent")}
          label="Perda (%)"
          step={0.5}
          value={perdaPercent}
          onChange={(valor) => onChangeRendimento({ perdaPercent: valor ?? 0 })}
          status={
            statusDoCampo(erros, "perdaPercent") ??
            (perdaPercent < 0
              ? { type: "error", message: "A perda não pode ser negativa." }
              : perdaPercent >= 100
                ? { type: "error", message: "A perda precisa ser menor que 100%." }
                : undefined)
          }
        />
      </section>
      {rendimentoSugerido && rendimentoDesatualizado ? (
        <Button
          label={`Atualizar rendimento para ${formatarPeso(rendimentoSugerido.rendimentoQtde, rendimentoSugerido.rendimentoUnidade)}`}
          variant="secondary"
          onClick={onAplicarRendimentoSugerido}
        />
      ) : null}
      <VStack gap={2}>
        <Button
          label={rotuloSalvarEContinuar}
          variant="secondary"
          isLoading={salvandoEtapa}
          onClick={onSalvarItensEContinuar}
        />
        <Text type="supporting">
          {statusEtapa
            || (temId
              ? pendente
                ? "Há alterações nos itens. Salvamos automaticamente em instantes para atualizar custo e nutrição."
                : "Itens sincronizados. Use o botão acima para seguir na jornada."
              : "Salve esta etapa para criar a receita e seguir para a nutrição.")}
        </Text>
      </VStack>
    </VStack>
  )
}
