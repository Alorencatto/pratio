"use client"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useEffect, useState } from "react"

import { PainelDoRotulo } from "@/components/nutricao/painel-do-rotulo"
import { PreviaNutricional } from "@/components/nutricao/previa-nutricional"
import {
  calcularPorcoesPorEmbalagem,
  porcoesEstaoAutomaticas,
} from "@/lib/domain/porcoes-do-rotulo"

import { ResumoNutricionalProduto, type CalculoNutricionalProduto, type ExplicacaoNutricional } from "./resumo-nutricional-produto"

type Unidade = "G" | "KG" | "ML" | "L" | "UN"

export function SecaoNutricionalProduto({
  id, celular, calculo, explicacao, bloqueios, itens, porcoes, peso, porcao, unidade, porcoesEmbalagem, medida, exibir, set,
  nomeProduto, logoUrl, nomeNegocio, corPrimaria, validadeDias, timezone,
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
  nomeProduto?: string
  logoUrl?: string | null
  nomeNegocio?: string
  corPrimaria?: string | null
  validadeDias?: number | null
  timezone?: string
}) {
  const calculado = calcularPorcoesPorEmbalagem({
    pesoLiquidoG: peso,
    porcaoQuantidade: porcao,
    porcaoUnidade: unidade,
  })
  const [manual, setManual] = useState(() => !porcoesEstaoAutomaticas(porcoesEmbalagem, calculado.valor))

  useEffect(() => {
    if (manual || calculado.valor === null || calculado.valor === undefined) return
    if (porcoesEmbalagem !== calculado.valor) set({ porcoesPorEmbalagem: calculado.valor })
    // set é estável o bastante para a tela; evita loop com identidade nova a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só reage a peso/porção/unidade
  }, [manual, calculado.valor, porcoesEmbalagem, peso, porcao, unidade])

  const Campos = celular ? VStack : HStack
  const vazio = (peso === null || peso === undefined)
    && (porcao === null || porcao === undefined)
    && (porcoesEmbalagem === null || porcoesEmbalagem === undefined)

  return (
    <VStack gap={3}>
      {id ? <ResumoNutricionalProduto calculo={calculo} explicacao={explicacao} pendenciasDoRotulo={bloqueios?.bloqueios.length ?? 0} /> : null}
      {id ? <PreviaNutricional tipo="produto" id={id} itens={itens} porcoes={porcoes ?? undefined} pesoLiquidoG={peso} /> : null}
      {id && bloqueios ? (
        <PainelDoRotulo
          produtoId={id}
          prontidao={bloqueios}
          nomeProduto={nomeProduto ?? "Produto"}
          logoUrl={logoUrl}
          nomeNegocio={nomeNegocio}
          corPrimaria={corPrimaria}
          validadeDias={validadeDias}
          timezone={timezone}
        />
      ) : null}
      <Heading level={2}>Porção do rótulo</Heading>
      {vazio ? (
        <Text size="sm" color="secondary">
          Informe peso líquido e porção; as porções por embalagem são calculadas.
        </Text>
      ) : null}
      <Campos gap={3} wrap={celular ? undefined : "wrap"} vAlign="end">
        <NumberInput label="Peso líquido (g)" min={0.001} value={peso ?? undefined} onChange={(pesoLiquidoG) => set({ pesoLiquidoG })} />
        <NumberInput label="Porção" min={0.001} value={porcao ?? undefined} onChange={(porcaoQuantidade) => set({ porcaoQuantidade })} />
        <Selector label="Unidade da porção" value={unidade ?? ""} onChange={(porcaoUnidade) => set({ porcaoUnidade: porcaoUnidade === "G" || porcaoUnidade === "ML" || porcaoUnidade === "UN" ? porcaoUnidade : null })} options={[{ value: "G", label: "g" }, { value: "ML", label: "ml" }, { value: "UN", label: "un" }]} hasClear />
        <VStack gap={1}>
          <NumberInput
            label="Porções por embalagem"
            min={0.001}
            value={porcoesEmbalagem ?? undefined}
            onChange={(porcoesPorEmbalagem) => {
              setManual(true)
              set({ porcoesPorEmbalagem })
            }}
            description={calculado.motivo ?? undefined}
          />
          <HStack gap={2} vAlign="center" wrap="wrap">
            <Badge
              label={manual ? "manual" : calculado.valor !== null && calculado.valor !== undefined ? "calculado" : "—"}
              variant={manual ? "warning" : calculado.valor !== null && calculado.valor !== undefined ? "success" : "neutral"}
            />
            {manual && calculado.valor !== null && calculado.valor !== undefined ? (
              <Button
                label="Voltar ao automático"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setManual(false)
                  set({ porcoesPorEmbalagem: calculado.valor })
                }}
              />
            ) : null}
          </HStack>
        </VStack>
        <TextInput label="Medida caseira" value={medida ?? ""} onChange={(medidaCaseira) => set({ medidaCaseira })} />
      </Campos>
      <Switch label="Exibir nutrição no produto" value={exibir ?? false} onChange={(exibirNutricional) => set({ exibirNutricional })} />
    </VStack>
  )
}
