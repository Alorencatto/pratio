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
import { margemMaximaExclusiva } from "@/lib/domain/preco"
import { formatarReais } from "@/lib/domain/rotulos"

export interface LinhaDeCustoDoProduto {
  chave: string
  nome: string
  origem: "insumo" | "receita"
  custoCentavos: number
  detalhes?: { nome: string; custoCentavos: number }[]
}

export interface SimulacaoDePreco {
  custoTotal: number
  custoMaoDeObra?: number
  custoIndireto?: number
  linhas?: LinhaDeCustoDoProduto[]
  precoSugeridoCentavos: number
  precoVendaCentavos: number
  margemRealPercent: number
  lucroUnitarioCentavos: number
  alerta: "OK" | "ATENCAO" | "NEGATIVA"
  taxaPagamentoPercent?: number
  impostoPercent?: number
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
  onContinuar?: () => void
  rotuloContinuar?: string
}

const pct = (v: number) => `${v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
const reais = (v: number) => formatarReais(Math.round(v))

/** Passo 3: custo e preço com demonstrativo por item e, nas receitas, o detalhe interno. */
export function ResumoDoPreco({
  simulacao, calculando, margemAlvoPercent, onMargemAlvo, precoVendaCentavos, onPrecoVenda, erros, acoes, onContinuar, rotuloContinuar,
}: Props) {
  const praticado = precoVendaCentavos ?? simulacao?.precoSugeridoCentavos ?? 0
  const linhas = simulacao?.linhas ?? []
  const taxa = simulacao?.taxaPagamentoPercent ?? 0
  const imposto = simulacao?.impostoPercent ?? 0
  const tetoMargem = margemMaximaExclusiva(taxa, imposto)
  const descricaoMargem =
    tetoMargem > 0
      ? `Usada para o preço sugerido. Máximo ${tetoMargem.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% com as taxas atuais (margem sobre o preço; 50% ≈ preço o dobro do custo líquido de taxas).`
      : "Usada para o preço sugerido. Com as taxas atuais não há espaço para margem."
  return (
    <>
      <Heading level={2}>3. Custo e preço</Heading>
      <VStack gap={1} aria-live="polite">
        {linhas.map((linha, indice) => (
          <VStack key={`${linha.origem}-${linha.chave}-${indice}`} gap={1}>
            <LinhaDeValor
              rotulo={linha.origem === "receita" ? `${linha.nome} (receita)` : linha.nome}
              valor={reais(linha.custoCentavos)}
            />
            {linha.detalhes?.map((detalhe, i) => (
              <LinhaDeValor key={`${linha.chave}-d-${i}`} rotulo={`·· ${detalhe.nome}`} valor={reais(detalhe.custoCentavos)} />
            ))}
          </VStack>
        ))}
        {linhas.length ? <Divider /> : null}
        {simulacao ? (
          <>
            {(simulacao.custoMaoDeObra ?? 0) > 0 ? <LinhaDeValor rotulo="Mão de obra" valor={reais(simulacao.custoMaoDeObra ?? 0)} /> : null}
            {(simulacao.custoIndireto ?? 0) > 0 ? <LinhaDeValor rotulo="Rateio indireto" valor={reais(simulacao.custoIndireto ?? 0)} /> : null}
            <LinhaDeValor rotulo="Custo total" valor={reais(simulacao.custoTotal)} destaque />
          </>
        ) : (
          <LinhaDeValor rotulo="Custo por unidade" valor="—" />
        )}
        <LinhaDeValor rotulo="Preço sugerido" valor={simulacao ? formatarReais(simulacao.precoSugeridoCentavos) : "—"} />
        {!simulacao ? (
          <Text size="sm" color="secondary">
            {calculando ? "Calculando…" : "Adicione itens à composição para ver custo e preço sugerido."}
          </Text>
        ) : (
          <Text size="sm" color="secondary">
            Estimativa com os preços atuais. Receitas mostram o rateio dos insumos.
          </Text>
        )}
      </VStack>
      <NumberInput
        id={idDoCampo("margemAlvoPercent")}
        label="Margem alvo (%)"
        description={descricaoMargem}
        min={0}
        max={Math.max(0, tetoMargem - 0.01)}
        step={0.5}
        value={margemAlvoPercent}
        onChange={(v) => onMargemAlvo(Math.min(v ?? 0, Math.max(0, tetoMargem - 0.01)))}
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
      {rotuloContinuar && onContinuar ? <Button label={rotuloContinuar} variant="secondary" width="100%" onClick={onContinuar} /> : null}
    </>
  )
}
