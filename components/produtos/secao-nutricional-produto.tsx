import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Token } from "@astryxdesign/core/Token"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useState } from "react"

import { PainelDoRotulo, type ProntidaoDoPainel } from "@/components/nutricao/painel-do-rotulo"
import { PreviaNutricional } from "@/components/nutricao/previa-nutricional"
import {
  calcularPorcoesPorEmbalagem,
  porcoesForamAjustadasManualmente,
  sugerirPorcao,
  type CalculoDePorcoes,
  type MotivoSemCalculoDePorcoes,
} from "@/lib/domain/porcoes"

import { ResumoNutricionalProduto, type CalculoNutricionalProduto, type ExplicacaoNutricional } from "./resumo-nutricional-produto"

type Unidade = "G" | "KG" | "ML" | "L" | "UN"
type UnidadeDaPorcao = "G" | "ML" | "UN"

const FORMATO_DE_PORCOES = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 })

const MENSAGENS_SEM_CALCULO: Record<MotivoSemCalculoDePorcoes, string> = {
  PESO_AUSENTE: "Informe o peso líquido (g) para calcular as porções.",
  PORCAO_AUSENTE: "Informe a porção (g) para calcular as porções por embalagem.",
  UNIDADE_AUSENTE: "Informe a unidade da porção (g) para calcular as porções.",
  UNIDADE_NAO_SUPORTADA: "Informe a porção em gramas; o peso líquido está em g.",
  RESULTADO_INVALIDO: "Confira o peso e a porção: o resultado não formou um número válido de porções.",
  LIMITE_EXCEDIDO: "O resultado passou de 10.000 porções. Confira o peso e a porção.",
}

function mensagemDoCalculo(calculo: CalculoDePorcoes, manual: boolean, unidade: UnidadeDaPorcao | null) {
  if (manual) {
    return calculo.valor === null
      ? "Valor manual. O cálculo automático não está disponível com os valores atuais."
      : `Valor manual. O cálculo atual com esses valores seria ${FORMATO_DE_PORCOES.format(calculo.valor)}.`
  }
  if (calculo.motivo === null) return "Calculado com peso líquido ÷ porção."
  if (calculo.motivo === "UNIDADE_NAO_SUPORTADA") {
    return unidade === "UN"
      ? "A porção em unidade não é aceita na etiqueta. Use g."
      : "Porção em ml não é calculada porque o peso líquido está em g. Informe o volume ou as porções manualmente."
  }
  return MENSAGENS_SEM_CALCULO[calculo.motivo]
}

export function SecaoNutricionalProduto({
  id, calculo, explicacao, bloqueios, aoEditarValidade, itens, peso, porcao, unidade, porcoesEmbalagem, medida, exibir, set,
}: {
  id?: string
  calculo: CalculoNutricionalProduto | null
  explicacao: ExplicacaoNutricional | null
  bloqueios: ProntidaoDoPainel | null
  aoEditarValidade: () => void
  itens: Array<{ insumoId?: string | null; receitaId?: string | null; quantidade: number; unidade: Unidade }>
  peso?: number | null
  porcao?: number | null
  unidade?: UnidadeDaPorcao | null
  porcoesEmbalagem?: number | null
  medida?: string | null
  exibir?: boolean
  set: (mudanca: {
    pesoLiquidoG?: number | null
    porcaoQuantidade?: number | null
    porcaoUnidade?: UnidadeDaPorcao | null
    porcoesPorEmbalagem?: number | null
    medidaCaseira?: string | null
    exibirNutricional?: boolean
  }) => void
}) {
  const calculoDePorcoes = calcularPorcoesPorEmbalagem({ pesoLiquidoG: peso, porcaoQuantidade: porcao, porcaoUnidade: unidade })
  const [manual, setManual] = useState(() => porcoesForamAjustadasManualmente(porcoesEmbalagem, calculoDePorcoes.valor))
  const vazio = !peso && !porcao && !porcoesEmbalagem
  const sugestaoDePorcao = sugerirPorcao({ pesoLiquidoG: peso, porcoesPorEmbalagem: porcoesEmbalagem, porcaoUnidade: unidade })
  const mostrarSugestao = !porcao && sugestaoDePorcao !== null
  const mostrarSelo = manual || calculoDePorcoes.valor !== null

  // Mantém o valor automático sincronizado sem sobrescrever um ajuste manual.
  useEffect(() => {
    if (manual || porcoesEmbalagem === calculoDePorcoes.valor) return
    set({ porcoesPorEmbalagem: calculoDePorcoes.valor })
  }, [calculoDePorcoes.valor, manual, porcoesEmbalagem, set])

  function mudarPeso(pesoLiquidoG: number | null) {
    const proximo = calcularPorcoesPorEmbalagem({ pesoLiquidoG, porcaoQuantidade: porcao, porcaoUnidade: unidade })
    set({ pesoLiquidoG, ...(manual ? {} : { porcoesPorEmbalagem: proximo.valor }) })
  }

  function mudarPorcao(porcaoQuantidade: number | null) {
    const proximo = calcularPorcoesPorEmbalagem({ pesoLiquidoG: peso, porcaoQuantidade, porcaoUnidade: unidade })
    set({ porcaoQuantidade, ...(manual ? {} : { porcoesPorEmbalagem: proximo.valor }) })
  }

  function mudarUnidade(valor: string | null | undefined) {
    const porcaoUnidade = valor === "G" || valor === "ML" || valor === "UN" ? valor : null
    const proximo = calcularPorcoesPorEmbalagem({ pesoLiquidoG: peso, porcaoQuantidade: porcao, porcaoUnidade })
    set({ porcaoUnidade, ...(manual ? {} : { porcoesPorEmbalagem: proximo.valor }) })
  }

  function mudarPorcoes(valor: number | null) {
    if (valor === null) {
      setManual(false)
      set({ porcoesPorEmbalagem: calculoDePorcoes.valor })
      return
    }
    setManual(true)
    set({ porcoesPorEmbalagem: valor })
  }

  function voltarAoAutomatico() {
    setManual(false)
    set({ porcoesPorEmbalagem: calculoDePorcoes.valor })
  }

  function usarSugestaoDePorcao() {
    if (sugestaoDePorcao === null) return
    set({ porcaoQuantidade: sugestaoDePorcao, ...(unidade === null ? { porcaoUnidade: "G" as const } : {}) })
  }

  return (
    <VStack gap={3}>
      {id ? <ResumoNutricionalProduto calculo={calculo} explicacao={explicacao} /> : null}
      {id ? <PreviaNutricional tipo="produto" id={id} itens={itens} porcoes={porcoesEmbalagem ?? undefined} pesoLiquidoG={peso} /> : null}
      {id && bloqueios ? <PainelDoRotulo produtoId={id} prontidao={bloqueios} aoEditarValidade={aoEditarValidade} /> : null}
      <Heading level={2}>Porção do rótulo</Heading>
      {vazio ? <Text size="sm" color="secondary">Informe peso líquido e porção; as porções por embalagem são calculadas.</Text> : null}
      <section className="pratio-campos-da-porcao">
        <NumberInput label="Peso líquido (g)" min={0.001} value={peso ?? undefined} onChange={mudarPeso} />
        <VStack gap={1}>
          <NumberInput label="Porção" min={0.001} value={porcao ?? undefined} onChange={mudarPorcao} />
          <Selector label="Unidade da porção" value={unidade ?? ""} onChange={mudarUnidade} options={[{ value: "G", label: "g" }, { value: "ML", label: "ml" }, { value: "UN", label: "un" }]} hasClear />
          {mostrarSugestao ? (
            <HStack gap={2} align="center" wrap="wrap">
              <Text size="sm" color="secondary">Sugestão: {FORMATO_DE_PORCOES.format(sugestaoDePorcao)} g (peso ÷ porções).</Text>
              <Button label="Usar sugestão" size="sm" variant="ghost" onClick={usarSugestaoDePorcao} />
            </HStack>
          ) : null}
        </VStack>
        <VStack gap={1}>
          <NumberInput label="Porções por embalagem" min={0.001} max={10_000} value={(manual ? porcoesEmbalagem : calculoDePorcoes.valor ?? porcoesEmbalagem) ?? undefined} onChange={mudarPorcoes} hasClear />
          <HStack gap={2} align="center" wrap="wrap">
            {mostrarSelo ? <Token label={manual ? "Manual" : "Calculado"} size="sm" color={manual ? "gray" : "green"} /> : null}
            <Text size="sm" color="secondary">{mensagemDoCalculo(calculoDePorcoes, manual, unidade ?? null)}</Text>
          </HStack>
          {manual && calculoDePorcoes.valor !== null ? <Button label="Voltar ao automático" size="sm" variant="ghost" onClick={voltarAoAutomatico} /> : null}
        </VStack>
        <TextInput label="Medida caseira" value={medida ?? ""} onChange={(medidaCaseira) => set({ medidaCaseira })} />
      </section>
      <Switch label="Exibir nutrição no produto" value={exibir ?? false} onChange={(exibirNutricional) => set({ exibirNutricional })} />
    </VStack>
  )
}
