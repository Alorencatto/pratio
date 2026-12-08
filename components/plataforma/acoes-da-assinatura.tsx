"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { consultar, postar } from "@/lib/http/cliente"
import type { obterNegocioPlataforma } from "@/lib/services/plataforma/negocios"

type Detalhe = Awaited<ReturnType<typeof obterNegocioPlataforma>>
type Assinatura = NonNullable<Detalhe["assinatura"]>
type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

const PLANOS = [
  { value: "gratis", label: "Grátis" },
  { value: "essencial", label: "Essencial" },
  { value: "pro", label: "Pro" },
]
const STATUS = [
  { value: "CORTESIA", label: "Cortesia" },
  { value: "ATIVA", label: "Ativa" },
  { value: "INADIMPLENTE", label: "Inadimplente" },
  { value: "CANCELADA", label: "Cancelada" },
]

export function AcoesDaAssinatura({
  tenantId,
  assinatura,
  trialAteEm,
  temDivergenciaModulos,
  aoAtualizar,
}: {
  tenantId: string
  assinatura: Assinatura
  trialAteEm: string | null
  temDivergenciaModulos: boolean
  aoAtualizar: (detalhe: Detalhe) => void
}) {
  const rota = `/api/v1/plataforma/negocios/${tenantId}/assinatura`
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  type StatusAdmin = "CORTESIA" | "ATIVA" | "INADIMPLENTE" | "CANCELADA"
  const [plano, setPlano] = useState(assinatura.plano.codigo)
  const [status, setStatus] = useState<StatusAdmin>(
    assinatura.status === "TRIAL" || assinatura.status === "CORTESIA" || assinatura.status === "ATIVA"
      || assinatura.status === "INADIMPLENTE" || assinatura.status === "CANCELADA"
      ? (assinatura.status === "TRIAL" ? "ATIVA" : assinatura.status)
      : "ATIVA",
  )
  const [trial, setTrial] = useState<DataAstryx | undefined>(trialAteEm?.slice(0, 10) as DataAstryx | undefined)
  const [cobranca, setCobranca] = useState<DataAstryx | undefined>(assinatura.proximaCobrancaEm?.slice(0, 10) as DataAstryx | undefined)
  const [valor, setValor] = useState("")
  const [dataPagamento, setDataPagamento] = useState<DataAstryx | undefined>()
  const [referencia, setReferencia] = useState("")
  const [pedidos, setPedidos] = useState<number | null>(assinatura.overrides.limitePedidosMesOverride)
  const [produtos, setProdutos] = useState<number | null>(assinatura.overrides.limiteProdutosOverride)
  const [membros, setMembros] = useState<number | null>(assinatura.overrides.limiteMembrosOverride)
  const [confirmarCancelar, setConfirmarCancelar] = useState(false)
  const [confirmarModulos, setConfirmarModulos] = useState(false)

  async function executar(corpo: unknown, depois?: () => void) {
    setOcupado(true)
    setErro("")
    try {
      await postar(rota, corpo)
      const detalhe = await consultar<Detalhe>(`/api/v1/plataforma/negocios/${tenantId}`)
      aoAtualizar(detalhe)
      depois?.()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.")
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Card padding={4}>
      <VStack gap={4}>
        <Heading level={2}>Ações de assinatura</Heading>
        {erro ? <Banner title={erro} status="error" collapsible={false} /> : null}

        <HStack gap={3} wrap="wrap" vAlign="end">
          <Selector label="Plano" value={plano} onChange={(v) => setPlano(v ?? plano)} options={PLANOS} />
          <Button label="Trocar plano" isDisabled={ocupado || plano === assinatura.plano.codigo} onClick={() => void executar({ acao: "plano", codigo: plano })} />
        </HStack>

        <HStack gap={3} wrap="wrap" vAlign="end">
          <Selector label="Status" value={status} onChange={(v) => setStatus((v as StatusAdmin | undefined) ?? status)} options={STATUS} />
          <Button
            label="Alterar status"
            isDisabled={ocupado || status === assinatura.status}
            onClick={() => {
              if (status === "CANCELADA") setConfirmarCancelar(true)
              else void executar({ acao: "status", status })
            }}
          />
        </HStack>

        <HStack gap={3} wrap="wrap" vAlign="end">
          <DateInput label="Estender trial até" value={trial} onChange={setTrial} hasClear />
          <Button label="Estender trial" isDisabled={ocupado || !trial} onClick={() => void executar({ acao: "trial", operacao: "estender", trialAteEm: trial })} />
          <Button label="Encerrar trial" variant="secondary" isDisabled={ocupado} onClick={() => void executar({ acao: "trial", operacao: "encerrar" })} />
        </HStack>

        <HStack gap={3} wrap="wrap" vAlign="end">
          <DateInput label="Próxima cobrança" value={cobranca} onChange={setCobranca} hasClear />
          <Button
            label="Definir cobrança"
            isDisabled={ocupado}
            onClick={() => void executar({ acao: "proximaCobranca", proximaCobrancaEm: cobranca ?? null })}
          />
        </HStack>

        <HStack gap={3} wrap="wrap" vAlign="end">
          <TextInput label="Valor pago (R$)" value={valor} onChange={setValor} />
          <DateInput label="Data do pagamento" value={dataPagamento} onChange={setDataPagamento} />
          <TextInput label="Referência" value={referencia} onChange={setReferencia} />
          <Button
            label="Registrar pagamento"
            isDisabled={ocupado || !valor.trim() || !dataPagamento || !referencia.trim()}
            onClick={() => {
              const reais = valor.trim().replace(",", ".")
              if (!/^\d{1,8}(\.\d{1,2})?$/.test(reais)) {
                setErro("Informe o valor em reais, com até duas casas.")
                return
              }
              void executar({
                acao: "pagamento",
                valorCentavos: Math.round(Number(reais) * 100),
                data: dataPagamento,
                referencia: referencia.trim(),
              }, () => {
                setValor("")
                setReferencia("")
                setDataPagamento(undefined)
              })
            }}
          />
        </HStack>

        <VStack gap={2}>
          <Text color="secondary">Overrides de limite (deixe vazio e salve com limpar para voltar ao plano)</Text>
          <HStack gap={3} wrap="wrap" vAlign="end">
            <NumberInput label="Pedidos/mês" value={pedidos} onChange={setPedidos} isIntegerOnly hasClear min={1} />
            <NumberInput label="Produtos" value={produtos} onChange={setProdutos} isIntegerOnly hasClear min={1} />
            <NumberInput label="Membros" value={membros} onChange={setMembros} isIntegerOnly hasClear min={1} />
            <Button
              label="Salvar overrides"
              isDisabled={ocupado}
              onClick={() => void executar({
                acao: "limites",
                limitePedidosMesOverride: pedidos,
                limiteProdutosOverride: produtos,
                limiteMembrosOverride: membros,
              })}
            />
          </HStack>
        </VStack>

        <HStack gap={3} wrap="wrap">
          <Button
            label="Aplicar módulos do plano"
            variant="secondary"
            isDisabled={ocupado || !temDivergenciaModulos}
            onClick={() => setConfirmarModulos(true)}
          />
        </HStack>
      </VStack>

      <ConfirmacaoDestrutiva
        aberta={confirmarCancelar}
        aoFechar={() => setConfirmarCancelar(false)}
        titulo="Cancelar assinatura?"
        descricao="O negócio volta ao plano Grátis. Os dados são preservados."
        rotuloAcao="Cancelar assinatura"
        carregando={ocupado}
        aoConfirmar={async () => {
          await executar({ acao: "status", status: "CANCELADA" })
          setConfirmarCancelar(false)
          setStatus("CANCELADA")
        }}
      />
      <ConfirmacaoDestrutiva
        aberta={confirmarModulos}
        aoFechar={() => setConfirmarModulos(false)}
        titulo="Aplicar módulos do plano?"
        descricao="Os módulos ativos do negócio serão alinhados aos inclusos no plano atual."
        rotuloAcao="Aplicar módulos"
        varianteAcao="primary"
        carregando={ocupado}
        aoConfirmar={async () => {
          await executar({ acao: "aplicarModulosDoPlano" })
          setConfirmarModulos(false)
        }}
      />
    </Card>
  )
}
