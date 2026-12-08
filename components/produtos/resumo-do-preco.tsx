"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Divider } from "@astryxdesign/core/Divider"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState, type ReactNode } from "react"

import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { LinhaDeValor } from "@/components/comuns/linha-de-valor"
import { formatarMoeda, formatarPercentualPtBr } from "@/lib/domain/formatacao"
import { margemAlvoMaximaPermitida, precoSugeridoEhAlto, validarMargemAlvo } from "@/lib/domain/preco"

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

const pct = (v: number) => formatarPercentualPtBr(v, 1)
const reais = (v: number) => formatarMoeda(Math.round(v))

/** Etapa de custo e preço com demonstrativo por item e, nas receitas, o detalhe interno. */
export function ResumoDoPreco({
  simulacao, calculando, margemAlvoPercent, onMargemAlvo, precoVendaCentavos, onPrecoVenda, erros, acoes, onContinuar, rotuloContinuar, titulo = "Custo e preço",
}: Props & { titulo?: string }) {
  const [confirmandoPrecoAlto, setConfirmandoPrecoAlto] = useState(false)
  const praticado = precoVendaCentavos ?? simulacao?.precoSugeridoCentavos ?? 0
  const linhas = simulacao?.linhas ?? []
  const taxa = simulacao?.taxaPagamentoPercent ?? 0
  const imposto = simulacao?.impostoPercent ?? 0
  const tetoMargem = margemAlvoMaximaPermitida(taxa, imposto)
  const erroMargemInline = validarMargemAlvo(margemAlvoPercent, taxa, imposto)
  const statusMargem = statusDoCampo(erros, "margemAlvoPercent") ?? (erroMargemInline ? { type: "error" as const, message: erroMargemInline } : undefined)
  const sugeridoAlto = Boolean(simulacao && precoSugeridoEhAlto(simulacao.precoSugeridoCentavos, simulacao.custoTotal))
  const descricaoMargem =
    tetoMargem > 0
      ? `Usada para o preço sugerido. Máximo ${formatarPercentualPtBr(tetoMargem)} com as taxas atuais (margem sobre o preço; 50% ≈ preço o dobro do custo líquido de taxas).`
      : "Usada para o preço sugerido. Com as taxas atuais não há espaço para margem."

  function aplicarPrecoSugerido() {
    if (!simulacao) return
    if (sugeridoAlto) {
      setConfirmandoPrecoAlto(true)
      return
    }
    onPrecoVenda(simulacao.precoSugeridoCentavos)
  }

  return (
    <>
      <ConfirmacaoDestrutiva
        aberta={confirmandoPrecoAlto}
        aoFechar={() => setConfirmandoPrecoAlto(false)}
        titulo="Aplicar preço sugerido muito acima do custo?"
        descricao={
          simulacao
            ? `O preço sugerido (${formatarMoeda(simulacao.precoSugeridoCentavos)}) está mais de 10 vezes acima do custo total (${reais(simulacao.custoTotal)}). Confirma aplicar este valor como preço praticado?`
            : ""
        }
        rotuloAcao="Aplicar preço sugerido"
        aoConfirmar={() => {
          if (simulacao) onPrecoVenda(simulacao.precoSugeridoCentavos)
          setConfirmandoPrecoAlto(false)
        }}
      />
      <Heading level={2}>{titulo}</Heading>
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
        <LinhaDeValor rotulo="Preço sugerido" valor={simulacao ? formatarMoeda(simulacao.precoSugeridoCentavos) : "—"} />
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
      {sugeridoAlto && simulacao ? (
        <Banner
          status="warning"
          title="Preço sugerido muito alto"
          description={`O preço sugerido (${formatarMoeda(simulacao.precoSugeridoCentavos)}) passa de 10x o custo total (${reais(simulacao.custoTotal)}). Revise a margem alvo antes de aplicar.`}
          collapsible={false}
        />
      ) : null}
      <NumberInput
        id={idDoCampo("margemAlvoPercent")}
        label="Margem alvo (%)"
        description={descricaoMargem}
        step={0.5}
        value={margemAlvoPercent}
        onChange={(v) => onMargemAlvo(v ?? 0)}
        status={statusMargem}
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
        <Button label="Usar preço sugerido" variant="secondary" size="sm" onClick={aplicarPrecoSugerido} />
      ) : null}
      <VStack gap={1}>
        <LinhaDeValor rotulo="Margem real" valor={simulacao ? pct(simulacao.margemRealPercent) : "—"} destaque />
        <LinhaDeValor rotulo="Lucro por unidade" valor={simulacao ? formatarMoeda(simulacao.lucroUnitarioCentavos) : "—"} />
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
