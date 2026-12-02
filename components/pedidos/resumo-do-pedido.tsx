"use client"

import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { Divider } from "@astryxdesign/core/Divider"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import type { ReactNode } from "react"

import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { LinhaDeValor } from "@/components/comuns/linha-de-valor"
import { formatarReais } from "@/lib/domain/rotulos"

import type { TipoDeDesconto, TotaisDoPedido } from "./totais-do-pedido"

interface Props {
  totais: TotaisDoPedido
  tipoEntrega: string
  taxa: number
  onTaxa: (centavos: number) => void
  tipoDesconto: TipoDeDesconto
  onTipoDesconto: (tipo: TipoDeDesconto) => void
  valorDesconto: number
  onValorDesconto: (valor: number) => void
  descontoMotivo: string
  onDescontoMotivo: (motivo: string) => void
  /** Só ao criar: o pedido começa pendente por padrão. */
  confirmar?: { valor: boolean; onChange: (v: boolean) => void }
  erros: ErroDeCampo[]
  acoes: ReactNode
}

const pct = (v: number) => `${v.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`

/**
 * Passo 3 do pedido: taxa e desconto com o resultado logo abaixo (subtotal, desconto, taxa, total,
 * custo e margem para quem vê custo), ao lado dos produtos e com Salvar sempre à vista (ADR 0038).
 */
export function ResumoDoPedido(p: Props) {
  const { totais } = p
  return (
    <>
      <Heading level={2}>3. Valores</Heading>
      {p.tipoEntrega === "ENTREGA" ? (
        <CampoMoeda id={idDoCampo("taxaEntregaCentavos")} label="Taxa de entrega" value={p.taxa} onChange={p.onTaxa} status={statusDoCampo(p.erros, "taxaEntregaCentavos")} />
      ) : null}
      <section className="pratio-linha-de-campos">
        <Selector
          label="Desconto"
          value={p.tipoDesconto}
          onChange={(v) => {
            p.onTipoDesconto((v as TipoDeDesconto) ?? "VALOR")
            p.onValorDesconto(0)
          }}
          options={[{ value: "VALOR", label: "Em reais" }, { value: "PERCENTUAL", label: "Em %" }]}
        />
        {p.tipoDesconto === "VALOR" ? (
          <CampoMoeda id={idDoCampo("desconto")} label="Valor" value={p.valorDesconto} onChange={p.onValorDesconto} status={statusDoCampo(p.erros, "desconto")} />
        ) : (
          <NumberInput id={idDoCampo("desconto")} label="Percentual" min={0} max={100} value={p.valorDesconto} onChange={(v) => p.onValorDesconto(v ?? 0)} status={statusDoCampo(p.erros, "desconto")} />
        )}
      </section>
      {p.valorDesconto > 0 ? (
        <TextInput
          id={idDoCampo("descontoMotivo")}
          label="Motivo do desconto"
          value={p.descontoMotivo}
          onChange={p.onDescontoMotivo}
          status={statusDoCampo(p.erros, "descontoMotivo")}
        />
      ) : null}
      <VStack gap={1} aria-live="polite">
        <LinhaDeValor rotulo="Subtotal" valor={formatarReais(totais.subtotal)} />
        <LinhaDeValor rotulo="Desconto" valor={totais.desconto ? `− ${formatarReais(totais.desconto)}` : formatarReais(0)} />
        <LinhaDeValor rotulo="Taxa de entrega" valor={formatarReais(totais.taxa)} />
        <LinhaDeValor rotulo="Total" valor={formatarReais(totais.total)} destaque />
        {totais.custo !== null ? (
          <>
            <LinhaDeValor rotulo="Custo dos produtos" valor={formatarReais(totais.custo)} />
            <LinhaDeValor
              rotulo="Margem"
              valor={`${formatarReais(totais.margem ?? 0)}${totais.margemPercent !== null ? ` · ${pct(totais.margemPercent)}` : ""}`}
            />
          </>
        ) : null}
      </VStack>
      {totais.custo !== null ? <Text size="sm" color="secondary">Margem antes das taxas de pagamento, que dependem de como o cliente pagar.</Text> : null}
      {totais.margem !== null && totais.margem < 0 ? (
        <Text size="sm" color="secondary">A margem ficou negativa: o desconto passou do que o pedido cobre.</Text>
      ) : null}
      {p.confirmar ? (
        <CheckboxInput label="Criar já confirmado" value={p.confirmar.valor} onChange={p.confirmar.onChange} description="Por padrão o pedido começa como pendente." />
      ) : null}
      <Divider />
      {p.acoes}
    </>
  )
}
