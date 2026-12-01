"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Dialog } from "@astryxdesign/core/Dialog"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { aplicarParcial, ErroApi, postar } from "@/lib/http/cliente"
import type { LinhaDeNegocio } from "@/lib/services/plataforma/negocios"

export type TipoAcaoNegocio = "status" | "pix" | "impersonar" | null

const STATUS_TENANT = [
  { value: "TRIAL", label: "Em teste" },
  { value: "ATIVO", label: "Ativo" },
  { value: "SUSPENSO", label: "Suspenso" },
  { value: "CANCELADO", label: "Cancelado" },
]

const STATUS_ASSINATURA = [
  { value: "CORTESIA", label: "Cortesia (piloto)" },
  { value: "TRIAL", label: "Em teste" },
  { value: "ATIVA", label: "Ativa" },
  { value: "INADIMPLENTE", label: "Inadimplente" },
  { value: "CANCELADA", label: "Cancelada" },
]

interface Props {
  negocio: LinhaDeNegocio | null
  acao: TipoAcaoNegocio
  onFechar: () => void
  onConcluido: () => void
}

export function DialogoAcoesNegocio({ negocio, acao, onFechar, onConcluido }: Props) {
  const router = useRouter()
  const [statusTenant, setStatusTenant] = useState(negocio?.status ?? "ATIVO")
  const [statusAssinatura, setStatusAssinatura] = useState(negocio?.assinaturaStatus ?? "CORTESIA")
  const [motivo, setMotivo] = useState("")
  const [valorReais, setValorReais] = useState("49,00")
  const [dataPagamento, setDataPagamento] = useState(() => new Date().toISOString().slice(0, 10))
  const [referencia, setReferencia] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState("")

  if (!negocio || !acao) return null

  async function salvarStatus() {
    if (!negocio) return
    setErro("")
    setEnviando(true)
    try {
      await aplicarParcial(`/api/v1/admin/tenants/${negocio.id}/status`, {
        statusTenant,
        statusAssinatura,
        motivo: motivo.trim() || undefined,
      })
      onConcluido()
      onFechar()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível atualizar o status.")
    } finally {
      setEnviando(false)
    }
  }

  async function salvarPix() {
    if (!negocio) return
    setErro("")
    const normalizado = Number(valorReais.replace(/\./g, "").replace(",", "."))
    const valorCentavos = Math.round(normalizado * 100)
    if (!Number.isFinite(valorCentavos) || valorCentavos <= 0) {
      setErro("Informe um valor válido em reais.")
      return
    }
    setEnviando(true)
    try {
      await postar(`/api/v1/admin/tenants/${negocio.id}/cobrancas-piloto`, {
        valorCentavos,
        dataPagamento,
        referencia,
        observacao: motivo.trim() || undefined,
      })
      onConcluido()
      onFechar()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível registrar o Pix.")
    } finally {
      setEnviando(false)
    }
  }

  async function iniciarImpersonacao() {
    if (!negocio) return
    setErro("")
    setEnviando(true)
    try {
      const res = await postar<{ destino: string }>("/api/v1/admin/impersonacao", {
        tenantId: negocio.id,
        motivo,
      })
      onFechar()
      router.push(res.destino || "/hoje")
      router.refresh()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível iniciar o acesso de suporte.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Dialog
      isOpen
      onOpenChange={(proximo) => {
        if (!proximo && !enviando) onFechar()
      }}
      purpose="form"
    >
      <VStack gap={4}>
        {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
        {acao === "status" ? (
          <>
            <Heading level={2}>Alterar status — {negocio.nome}</Heading>
            <Selector
              label="Status do negócio"
              value={statusTenant}
              onChange={(v) => setStatusTenant(v ?? "ATIVO")}
              options={STATUS_TENANT}
            />
            <Selector
              label="Status da assinatura"
              value={statusAssinatura}
              onChange={(v) => setStatusAssinatura(v ?? "CORTESIA")}
              options={STATUS_ASSINATURA}
            />
            <TextInput label="Motivo (opcional)" value={motivo} onChange={setMotivo} />
            <HStack gap={2} hAlign="end">
              <Button label="Cancelar" variant="secondary" isDisabled={enviando} onClick={onFechar} />
              <Button label="Salvar status" variant="primary" isLoading={enviando} onClick={salvarStatus} />
            </HStack>
          </>
        ) : null}

        {acao === "pix" ? (
          <>
            <Heading level={2}>Registrar Pix do piloto — {negocio.nome}</Heading>
            <Text size="sm" color="secondary">
              Lançamento manual auditado sem gateway (Fase 1a).
            </Text>
            <TextInput label="Valor em R$ (ex.: 49,00)" value={valorReais} onChange={setValorReais} isRequired />
            <TextInput label="Data do pagamento (AAAA-MM-DD)" value={dataPagamento} onChange={setDataPagamento} isRequired />
            <TextInput label="Referência / ID Pix" value={referencia} onChange={setReferencia} isRequired />
            <TextInput label="Observação (opcional)" value={motivo} onChange={setMotivo} />
            <HStack gap={2} hAlign="end">
              <Button label="Cancelar" variant="secondary" isDisabled={enviando} onClick={onFechar} />
              <Button
                label="Registrar Pix"
                variant="primary"
                isLoading={enviando}
                isDisabled={referencia.trim().length < 3}
                onClick={salvarPix}
              />
            </HStack>
          </>
        ) : null}

        {acao === "impersonar" ? (
          <>
            <Heading level={2}>Acessar como suporte — {negocio.nome}</Heading>
            <Text size="sm" color="secondary">
              O acesso dura 30 minutos, exibe um banner visível no topo e registra o motivo e seu usuário na trilha de auditoria.
            </Text>
            <TextInput
              label="Motivo do suporte (obrigatório)"
              value={motivo}
              onChange={setMotivo}
              isRequired
            />
            <HStack gap={2} hAlign="end">
              <Button label="Cancelar" variant="secondary" isDisabled={enviando} onClick={onFechar} />
              <Button
                label="Iniciar acesso auditado"
                variant="primary"
                isLoading={enviando}
                isDisabled={motivo.trim().length < 5}
                onClick={iniciarImpersonacao}
              />
            </HStack>
          </>
        ) : null}
      </VStack>
    </Dialog>
  )
}
