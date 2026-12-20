"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import {
  MOTIVO_TEXTO_PADRAO,
  MOTIVOS_PADRAO_PERDA,
  ROTULO_MOTIVO_PERDA,
  type MotivoPadraoPerda,
} from "@/lib/domain/perda-estoque"
import { ErroApi, postar } from "@/lib/http/cliente"

export type AlvoDePerda =
  | { tipo: "INSUMO"; id: string; nome: string; unidade: string }
  | { tipo: "PRODUTO"; id: string; nome: string; unidade: string }

/**
 * Atalho de perda com motivo padronizado (#200).
 * No modo foco exige no máximo quantidade + motivo + confirmar.
 */
export function DialogoRegistrarPerda({
  aberto,
  alvos,
  aoFechar,
  aoRegistrado,
}: {
  aberto: boolean
  alvos: AlvoDePerda[]
  aoFechar: () => void
  aoRegistrado?: () => void
}) {
  const [alvoId, setAlvoId] = useState(alvos[0]?.id ?? "")
  const [quantidade, setQuantidade] = useState("")
  const [motivoPadrao, setMotivoPadrao] = useState<MotivoPadraoPerda>("ERRO_PREPARO")
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const alvo = alvos.find((a) => a.id === alvoId) ?? alvos[0]

  async function confirmar() {
    if (!alvo || ocupado) return
    setOcupado(true)
    setErro(null)
    try {
      const rota =
        alvo.tipo === "PRODUTO" ? "/api/v1/estoque/produtos/movimentacoes" : "/api/v1/estoque/movimentacoes"
      await postar(rota, {
        ...(alvo.tipo === "PRODUTO" ? { produtoId: alvo.id } : { insumoId: alvo.id }),
        tipo: "PERDA",
        quantidade: quantidade.trim().replace(",", "."),
        motivo: MOTIVO_TEXTO_PADRAO[motivoPadrao],
        motivoPadrao,
      })
      setQuantidade("")
      aoRegistrado?.()
      aoFechar()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível registrar a perda.")
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Dialog
      isOpen={aberto}
      onOpenChange={(abertoAgora) => {
        if (!abertoAgora) aoFechar()
      }}
      purpose="form"
    >
      <VStack gap={4}>
        <Heading level={2}>Registrar perda</Heading>
        <Text color="secondary">Informe a quantidade e o motivo. A baixa usa o lote que vence primeiro.</Text>
        {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
        {alvos.length > 1 ? (
          <Selector
            label="Item"
            value={alvo?.id ?? ""}
            onChange={setAlvoId}
            options={alvos.map((a) => ({ value: a.id, label: a.nome }))}
          />
        ) : alvo ? (
          <Text weight="semibold">{alvo.nome}</Text>
        ) : (
          <Text color="secondary">Nenhum item disponível para perda.</Text>
        )}
        <TextInput
          label={`Quantidade${alvo ? ` (${alvo.unidade.toLowerCase()})` : ""}`}
          value={quantidade}
          onChange={setQuantidade}
          inputMode="decimal"
        />
        <Selector
          label="Motivo"
          value={motivoPadrao}
          onChange={(valor) => setMotivoPadrao(valor as MotivoPadraoPerda)}
          options={MOTIVOS_PADRAO_PERDA.map((m) => ({ value: m, label: ROTULO_MOTIVO_PERDA[m] }))}
        />
        <HStack gap={2} wrap="wrap">
          <Button
            label="Confirmar perda"
            variant="primary"
            size="lg"
            isLoading={ocupado}
            isDisabled={!alvo || !quantidade.trim() || ocupado}
            onClick={() => void confirmar()}
          />
          <Button label="Cancelar" variant="secondary" size="lg" onClick={aoFechar} />
        </HStack>
      </VStack>
    </Dialog>
  )
}
