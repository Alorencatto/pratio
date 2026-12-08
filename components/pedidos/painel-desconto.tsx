"use client"

import { Button } from "@astryxdesign/core/Button"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList"
import { Heading } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { postar } from "@/lib/http/cliente"

interface PainelDescontoProps {
  pedidoId: string
  carregando: boolean
  executar: (fn: () => Promise<unknown>) => Promise<void>
}

/** Aplicação de desconto em seção recolhível (RF-410). */
export function PainelDesconto({ pedidoId, carregando, executar }: PainelDescontoProps) {
  const [tipo, setTipo] = useState("VALOR")
  const [valor, setValor] = useState(0)
  const [motivo, setMotivo] = useState("")

  return (
    <Collapsible defaultIsOpen={false} trigger={<Heading level={3}>Aplicar desconto</Heading>}>
      <VStack gap={3}>
        <RadioList label="Formato" value={tipo} onChange={setTipo}>
          <RadioListItem value="VALOR" label="Valor em reais" />
          <RadioListItem value="PERCENTUAL" label="Percentual" />
        </RadioList>
        {tipo === "VALOR" ? (
          <CampoMoeda label="Desconto" value={valor} onChange={setValor} />
        ) : (
          <NumberInput
            label="Desconto (%)"
            value={valor}
            onChange={(v) => setValor(v ?? 0)}
            status={valor < 0 || valor > 100 ? { type: "error", message: "Informe um percentual entre 0% e 100%." } : undefined}
          />
        )}
        <TextInput label="Motivo" value={motivo} onChange={setMotivo} />
        <Button
          label="Salvar desconto"
          variant="secondary"
          size="lg"
          isLoading={carregando}
          isDisabled={motivo.trim().length < 3 || valor < 0 || (tipo === "PERCENTUAL" && valor > 100)}
          onClick={() =>
            executar(() =>
              postar(`/api/v1/pedidos/${pedidoId}/desconto`, {
                desconto:
                  tipo === "VALOR"
                    ? { tipo: "VALOR", centavos: valor }
                    : { tipo: "PERCENTUAL", percent: valor },
                motivo,
              }),
            )
          }
        />
      </VStack>
    </Collapsible>
  )
}
