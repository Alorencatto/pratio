import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { PainelDoRotulo } from "@/components/nutricao/painel-do-rotulo"
import { PreviaNutricional } from "@/components/nutricao/previa-nutricional"

import { ResumoNutricionalProduto, type CalculoNutricionalProduto, type ExplicacaoNutricional } from "./resumo-nutricional-produto"

type Unidade = "G" | "KG" | "ML" | "L" | "UN"

export function SecaoNutricionalProduto({
  id, celular, calculo, explicacao, bloqueios, itens, porcoes, peso, porcao, unidade, porcoesEmbalagem, medida, exibir, set,
}: {
  id?: string
  celular: boolean
  calculo: CalculoNutricionalProduto | null
  explicacao: ExplicacaoNutricional | null
  bloqueios: { pronta: boolean; bloqueios: Array<{ codigo: string; mensagem: string }> } | null
  itens: Array<{ insumoId?: string | null; receitaId?: string | null; quantidade: number; unidade: Unidade }>
  porcoes?: number | null
  peso?: number | null
  porcao?: number | null
  unidade?: "G" | "ML" | "UN" | null
  porcoesEmbalagem?: number | null
  medida?: string | null
  exibir?: boolean
  set: (mudanca: {
    pesoLiquidoG?: number | null
    porcaoQuantidade?: number | null
    porcaoUnidade?: "G" | "ML" | "UN" | null
    porcoesPorEmbalagem?: number | null
    medidaCaseira?: string | null
    exibirNutricional?: boolean
  }) => void
}) {
  const Campos = celular ? VStack : HStack
  return (
    <VStack gap={3}>
      {id ? <ResumoNutricionalProduto calculo={calculo} explicacao={explicacao} /> : null}
      {id ? <PreviaNutricional tipo="produto" id={id} itens={itens} porcoes={porcoes ?? undefined} pesoLiquidoG={peso} /> : null}
      {id && bloqueios ? <PainelDoRotulo produtoId={id} prontidao={bloqueios} /> : null}
      <Heading level={2}>Porção do rótulo</Heading>
      <Campos gap={3} wrap={celular ? undefined : "wrap"}>
        <NumberInput label="Peso líquido (g)" min={0.001} value={peso ?? undefined} onChange={(pesoLiquidoG) => set({ pesoLiquidoG })} />
        <NumberInput label="Porção" min={0.001} value={porcao ?? undefined} onChange={(porcaoQuantidade) => set({ porcaoQuantidade })} />
        <Selector label="Unidade da porção" value={unidade ?? ""} onChange={(porcaoUnidade) => set({ porcaoUnidade: porcaoUnidade === "G" || porcaoUnidade === "ML" || porcaoUnidade === "UN" ? porcaoUnidade : null })} options={[{ value: "G", label: "g" }, { value: "ML", label: "ml" }, { value: "UN", label: "un" }]} hasClear />
        <NumberInput label="Porções por embalagem" min={0.001} value={porcoesEmbalagem ?? undefined} onChange={(porcoesPorEmbalagem) => set({ porcoesPorEmbalagem })} />
        <TextInput label="Medida caseira" value={medida ?? ""} onChange={(medidaCaseira) => set({ medidaCaseira })} />
      </Campos>
      <Switch label="Exibir nutrição no produto" value={exibir ?? false} onChange={(exibirNutricional) => set({ exibirNutricional })} />
    </VStack>
  )
}
