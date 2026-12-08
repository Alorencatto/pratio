"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { postar } from "@/lib/http/cliente"
import type { LinhaDeNegocio } from "@/lib/services/plataforma/negocios"
import type { PlanoSaasLinha } from "@/lib/services/plataforma/planos"

const STATUS_ASSINATURA = [
  { value: "TRIAL", label: "Em teste" },
  { value: "CORTESIA", label: "Cortesia" },
  { value: "ATIVA", label: "Ativa" },
  { value: "INADIMPLENTE", label: "Inadimplente" },
  { value: "CANCELADA", label: "Cancelada" },
]

function FormularioDaAssinatura({
  selecionado,
  planos,
}: {
  selecionado: LinhaDeNegocio
  planos: PlanoSaasLinha[]
}) {
  const router = useRouter()
  const [plano, setPlano] = useState(selecionado.plano ?? "")
  const [status, setStatus] = useState(selecionado.statusAssinatura ?? "")
  const [creditosExtra, setCreditosExtra] = useState("")
  const [motivoCreditos, setMotivoCreditos] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean }>()

  async function executar(acao: () => Promise<void>, texto: string) {
    setOcupado(true)
    setAviso(undefined)
    try {
      await acao()
      setAviso({ texto, erro: false })
      router.refresh()
    } catch (erro) {
      setAviso({ texto: erro instanceof Error ? erro.message : "Não foi possível concluir.", erro: true })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <VStack gap={3}>
      {aviso ? <Banner title={aviso.texto} status={aviso.erro ? "error" : "success"} collapsible={false} /> : null}
      <Text type="supporting" color="secondary">
        Dono: {selecionado.dono} · Status do negócio: {selecionado.status} · Cobrança: {selecionado.statusAssinatura ?? "—"}
      </Text>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <Selector
          label="Plano"
          value={plano}
          onChange={(v) => setPlano(v ?? "")}
          options={planos.filter((p) => p.ativo || p.codigo === selecionado.plano).map((p) => ({
            value: p.codigo,
            label: `${p.nome} · créditos ${p.limiteCreditosAssistenteMes ?? "∞"}`,
          }))}
        />
        <Button
          label="Salvar plano"
          variant="primary"
          isDisabled={ocupado || !plano || plano === selecionado.plano}
          onClick={() => void executar(async () => {
            if (!plano) return
            await postar(`/api/v1/plataforma/negocios/${selecionado.id}/assinatura`, {
              acao: "plano",
              codigo: plano,
            })
          }, "Plano do negócio atualizado.")}
        />
      </HStack>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <Selector
          label="Status da cobrança"
          value={status}
          onChange={(v) => setStatus(v ?? "")}
          options={STATUS_ASSINATURA}
        />
        <Button
          label="Salvar status da cobrança"
          variant="secondary"
          isDisabled={ocupado || !status || status === selecionado.statusAssinatura}
          onClick={() => void executar(async () => {
            if (!status) return
            await postar(`/api/v1/plataforma/negocios/${selecionado.id}/assinatura`, {
              acao: "status",
              status,
            })
          }, "Status da cobrança atualizado.")}
        />
      </HStack>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <TextInput label="Créditos extras do assistente" inputMode="numeric" value={creditosExtra} onChange={setCreditosExtra} />
        <TextInput label="Motivo dos créditos" value={motivoCreditos} onChange={setMotivoCreditos} />
        <Button
          label="Conceder créditos"
          variant="secondary"
          isDisabled={ocupado || !creditosExtra.trim() || motivoCreditos.trim().length < 5}
          onClick={() => void executar(async () => {
            const quantidade = Number(creditosExtra)
            if (!Number.isInteger(quantidade) || quantidade < 1) {
              throw new Error("Informe uma quantidade inteira de créditos.")
            }
            await postar(`/api/v1/plataforma/negocios/${selecionado.id}/creditos-assistente`, {
              quantidade,
              motivo: motivoCreditos,
            })
            setCreditosExtra("")
            setMotivoCreditos("")
          }, "Créditos concedidos.")}
        />
      </HStack>
    </VStack>
  )
}

/** RF-010: troca plano/status e concede créditos extras a qualquer negócio. */
export function PainelDeAssinaturaNegocio({
  linhas,
  planos,
}: {
  linhas: LinhaDeNegocio[]
  planos: PlanoSaasLinha[]
}) {
  const [tenantId, setTenantId] = useState(linhas[0]?.id ?? "")
  const selecionado = linhas.find((l) => l.id === tenantId)

  if (linhas.length === 0) {
    return (
      <VStack gap={2}>
        <Heading level={2}>Assinatura do negócio</Heading>
        <Text color="secondary">Nenhum negócio para gerenciar ainda.</Text>
      </VStack>
    )
  }

  return (
    <VStack gap={4}>
      <Heading level={2}>Assinatura do negócio</Heading>
      <Text color="secondary">
        Troque o plano, o status da cobrança ou conceda créditos extras do assistente neste mês.
      </Text>
      <Selector
        label="Negócio"
        value={tenantId}
        onChange={(v) => v && setTenantId(v)}
        options={linhas.map((l) => ({
          value: l.id,
          label: `${l.nome} (/${l.slug}) · ${l.plano ?? "sem plano"}`,
        }))}
      />
      {selecionado ? (
        <FormularioDaAssinatura
          key={`${selecionado.id}-${selecionado.plano}-${selecionado.statusAssinatura}`}
          selecionado={selecionado}
          planos={planos}
        />
      ) : null}
    </VStack>
  )
}
