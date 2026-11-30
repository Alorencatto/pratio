"use client"

import { Button } from "@astryxdesign/core/Button"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { formatarReais, ROTULO_METODO_PAGAMENTO } from "@/lib/domain/rotulos"
import type { MetodoPagamento } from "@/lib/generated/prisma/enums"
import { postar } from "@/lib/http/cliente"

export interface PagamentoItem {
  id: string
  metodo: MetodoPagamento
  valorCentavos: number
  status: string
}

interface PainelPagamentoProps {
  pedidoId: string
  saldoCentavos: number
  podeRegistrar: boolean
  podeEstornar: boolean
  pagamentos: PagamentoItem[]
  carregando: boolean
  executar: (fn: () => Promise<unknown>) => Promise<void>
}

const METODOS: MetodoPagamento[] = ["PIX", "DINHEIRO", "CARTAO", "TRANSFERENCIA", "OUTRO"]

/** Registro e estorno de pagamentos recolhidos por padrão para manter o detalhe enxuto (RF-404). */
export function PainelPagamento({
  pedidoId,
  saldoCentavos,
  podeRegistrar,
  podeEstornar,
  pagamentos,
  carregando,
  executar,
}: PainelPagamentoProps) {
  const [metodo, setMetodo] = useState<MetodoPagamento>("PIX")
  const [valorPagamento, setValorPagamento] = useState(0)
  const [estornoId, setEstornoId] = useState("")
  const [motivoEstorno, setMotivoEstorno] = useState("")

  const confirmados = pagamentos.filter((p) => p.status === "CONFIRMADO")
  const mostrarEstorno = podeEstornar && confirmados.length > 0

  if (!podeRegistrar && !mostrarEstorno) return null

  return (
    <VStack gap={3}>
      {podeRegistrar ? (
        <Collapsible defaultIsOpen={false} trigger={<Heading level={3}>Registrar pagamento</Heading>}>
          <VStack gap={3}>
            <Text>Saldo restante: {formatarReais(saldoCentavos)}</Text>
            <RadioList
              label="Método"
              value={metodo}
              onChange={(valor) => setMetodo(valor as MetodoPagamento)}
            >
              {METODOS.map((m) => (
                <RadioListItem key={m} value={m} label={ROTULO_METODO_PAGAMENTO[m]} />
              ))}
            </RadioList>
            <CampoMoeda
              label="Valor do pagamento"
              value={valorPagamento}
              onChange={setValorPagamento}
            />
            <Button
              label="Registrar"
              variant="secondary"
              size="lg"
              isLoading={carregando}
              onClick={() =>
                executar(() =>
                  postar(`/api/v1/pedidos/${pedidoId}/pagamentos`, {
                    metodo,
                    valorCentavos: valorPagamento,
                  }),
                )
              }
            />
          </VStack>
        </Collapsible>
      ) : null}

      {mostrarEstorno ? (
        <Collapsible defaultIsOpen={false} trigger={<Heading level={3}>Estornar lançamento</Heading>}>
          <VStack gap={3}>
            <Selector
              label="Pagamento"
              value={estornoId}
              onChange={(v) => setEstornoId(v ?? "")}
              options={confirmados.map((p) => ({
                value: p.id,
                label: `${ROTULO_METODO_PAGAMENTO[p.metodo]} · ${formatarReais(p.valorCentavos)}`,
              }))}
            />
            <TextInput label="Motivo do estorno" value={motivoEstorno} onChange={setMotivoEstorno} />
            <Button
              label="Estornar pagamento"
              variant="secondary"
              size="lg"
              isLoading={carregando}
              isDisabled={!estornoId || motivoEstorno.trim().length < 3}
              onClick={() =>
                executar(() =>
                  postar(`/api/v1/pedidos/${pedidoId}/pagamentos/${estornoId}/estornar`, {
                    motivo: motivoEstorno,
                  }),
                )
              }
            />
          </VStack>
        </Collapsible>
      ) : null}
    </VStack>
  )
}
