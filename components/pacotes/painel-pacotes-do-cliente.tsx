"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { Selector } from "@astryxdesign/core/Selector"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { formatarReais } from "@/lib/domain/rotulos"
import { ErroApi, postar } from "@/lib/http/cliente"

type PacoteItem = {
  id: string
  nome: string
  saldoUnidades: number
  quantidadeUnidades: number
  precoCentavos: number
  status: string
  venceEm: string | null
  alertaVencimento: boolean
  alertaSaldoBaixo: boolean
}

type ModeloOpcao = { id: string; nome: string; precoCentavos: number; quantidadeUnidades: number }

const METODOS = [
  { value: "PIX", label: "Pix" },
  { value: "DINHEIRO", label: "Dinheiro" },
  { value: "CARTAO", label: "Cartão" },
  { value: "TRANSFERENCIA", label: "Transferência" },
  { value: "OUTRO", label: "Outro" },
]

export function PainelPacotesDoCliente({
  clienteId,
  pacotesIniciais,
  modelos,
}: {
  clienteId: string
  pacotesIniciais: PacoteItem[]
  modelos: ModeloOpcao[]
}) {
  const [pacotes, setPacotes] = useState(pacotesIniciais)
  const [modeloId, setModeloId] = useState(modelos[0]?.id ?? "")
  const [metodo, setMetodo] = useState("PIX")
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [vendendo, setVendendo] = useState(false)

  async function vender() {
    if (!modeloId) return
    setOcupado(true)
    setErro(null)
    setOk(null)
    try {
      const criado = await postar<PacoteItem>(`/api/v1/clientes/${clienteId}/pacotes`, {
        modeloPacoteId: modeloId,
        metodo,
      })
      setPacotes((atuais) => [criado, ...atuais])
      setOk("Pacote vendido.")
      setVendendo(false)
    } catch (falha) {
      setErro(falha instanceof ErroApi ? falha.message : "Não foi possível vender o pacote.")
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Card padding={4}>
      <VStack gap={3}>
        <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
          <Heading level={2}>Pacotes</Heading>
          {modelos.length > 0 ? (
            <Button
              label={vendendo ? "Fechar venda" : "Vender pacote"}
              variant={vendendo ? "ghost" : "secondary"}
              size="sm"
              onClick={() => setVendendo((v) => !v)}
            />
          ) : null}
        </HStack>
        {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
        {ok ? <Banner status="success" title={ok} collapsible={false} /> : null}
        {vendendo ? (
          <VStack gap={3}>
            <Selector
              label="Modelo"
              value={modeloId}
              onChange={(v) => v && setModeloId(v)}
              options={modelos.map((m) => ({
                value: m.id,
                label: `${m.nome} · ${m.quantidadeUnidades} un · ${formatarReais(m.precoCentavos)}`,
              }))}
            />
            <Selector label="Pagamento" value={metodo} onChange={(v) => v && setMetodo(v)} options={METODOS} />
            <Button
              label={ocupado ? "Registrando…" : "Confirmar venda"}
              onClick={() => void vender()}
              isDisabled={ocupado || !modeloId}
            />
          </VStack>
        ) : null}
        {pacotes.length === 0 ? (
          <EmptyState isCompact title="Sem pacotes" description="Venda um pacote para este cliente começar a abater unidades." />
        ) : (
          <List hasDividers>
            {pacotes.map((p) => (
              <ListItem
                key={p.id}
                label={p.nome}
                description={`Saldo ${p.saldoUnidades}/${p.quantidadeUnidades}${p.venceEm ? ` · vence ${p.venceEm.split("-").reverse().join("/")}` : ""}`}
                endContent={
                  <StatusDot
                    variant={p.status === "ATIVO" ? "success" : p.status === "VENCIDO" ? "error" : "neutral"}
                    label={p.status}
                  />
                }
              />
            ))}
          </List>
        )}
      </VStack>
    </Card>
  )
}
