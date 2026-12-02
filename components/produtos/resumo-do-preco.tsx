"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Divider } from "@astryxdesign/core/Divider"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import type { ReactNode } from "react"

import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { LinhaDeValor } from "@/components/comuns/linha-de-valor"
import { formatarReais } from "@/lib/domain/rotulos"

export interface SimulacaoDePreco {
  custoTotal: number
  custoIndireto?: number
  precoSugeridoCentavos: number
  precoVendaCentavos: number
  margemRealPercent: number
  lucroUnitarioCentavos: number
  alerta: "OK" | "ATENCAO" | "NEGATIVA"
}

interface Props {
  simulacao: SimulacaoDePreco | null
  calculando: boolean
  margemAlvoPercent: number
  onMargemAlvo: (percent: number) => void
  precoVendaCentavos: number | undefined
  onPrecoVenda: (centavos: number) => void
  erros: ErroDeCampo[]
  acoes: ReactNode
}

const pct = (v: number) => `${v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`

/**
 * Passo 3: custo e preço, ao lado da composição (RF-205, RF-206).
 * Custo, sugerido, margem, praticado e Salvar ficam juntos e sempre visíveis no desktop (ADR 0038).
 */
export function ResumoDoPreco({ simulacao, calculando, margemAlvoPercent, onMargemAlvo, precoVendaCentavos, onPrecoVenda, erros, acoes }: Props) {
  const praticado = precoVendaCentavos ?? simulacao?.precoSugeridoCentavos ?? 0
  return (
    <>
      <Heading level={2}>3. Custo e preço</Heading>
      <VStack gap={1} aria-live="polite">
        <LinhaDeValor rotulo="Custo por unidade" valor={simulacao ? formatarReais(simulacao.custoTotal) : "—"} />
        {simulacao?.custoIndireto ? <LinhaDeValor rotulo="Inclui rateio indireto" valor={formatarReais(simulacao.custoIndireto)} /> : null}
        <LinhaDeValor rotulo="Preço sugerido" valor={simulacao ? formatarReais(simulacao.precoSugeridoCentavos) : "—"} />
        {!simulacao ? (
          <Text size="sm" color="secondary">
            {calculando ? "Calculando…" : "Adicione itens à composição para ver custo e preço sugerido."}
          </Text>
        ) : null}
      </VStack>
      <NumberInput
        id={idDoCampo("margemAlvoPercent")}
        label="Margem alvo (%)"
        description="Usada para o preço sugerido."
        min={0}
        max={99.99}
        step={0.5}
        value={margemAlvoPercent}
        onChange={(v) => onMargemAlvo(v ?? 0)}
        status={statusDoCampo(erros, "margemAlvoPercent")}
      />
      <CampoMoeda
        id={idDoCampo("precoVendaCentavos")}
        label="Preço praticado"
        description={precoVendaCentavos === undefined ? "Igual ao sugerido até você mudar." : undefined}
        value={praticado}
        onChange={onPrecoVenda}
        status={statusDoCampo(erros, "precoVendaCentavos")}
      />
      {simulacao && praticado !== simulacao.precoSugeridoCentavos ? (
        <Button label="Usar preço sugerido" variant="secondary" size="sm" onClick={() => onPrecoVenda(simulacao.precoSugeridoCentavos)} />
      ) : null}
      <VStack gap={1}>
        <LinhaDeValor rotulo="Margem real" valor={simulacao ? pct(simulacao.margemRealPercent) : "—"} destaque />
        <LinhaDeValor rotulo="Lucro por unidade" valor={simulacao ? formatarReais(simulacao.lucroUnitarioCentavos) : "—"} />
      </VStack>
      {simulacao?.alerta === "NEGATIVA" ? (
        <Banner status="error" title="Margem negativa" description="O preço praticado não cobre o custo com taxas e impostos. Suba o preço ou revise a composição." collapsible={false} />
      ) : simulacao?.alerta === "ATENCAO" ? (
        <Banner status="warning" title="Margem baixa" description="A margem real está abaixo da metade da margem alvo." collapsible={false} />
      ) : null}
      <Divider />
      {acoes}
    </>
  )
}
