"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { dataBrasileira } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"
import { aplicarParcial, consultar, postar } from "@/lib/http/cliente"
import type { LinhaDeNegocio } from "@/lib/services/plataforma/negocios"

type Pix = { id: string; data: string; referencia: string; valorCentavos: number }
const COLUNAS_PIX: TableColumn<Pix>[] = [
  { key: "data", header: "Data do Pix", renderCell: (pix) => dataBrasileira(pix.data) },
  { key: "referencia", header: "Referência" },
  { key: "valorCentavos", header: "Valor", renderCell: (pix) => formatarReais(pix.valorCentavos) },
]
const ROTA = "/api/v1/plataforma/piloto"
const STATUS = [
  { value: "ATIVO", label: "Ativo" },
  { value: "SUSPENSO", label: "Suspenso" },
  { value: "CANCELADO", label: "Cancelado" },
]
type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`

export function PainelDoPiloto({ linhas }: { linhas: LinhaDeNegocio[] }) {
  const router = useRouter()
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [link, setLink] = useState("")
  const [tenant, setTenant] = useState<string>()
  const [status, setStatus] = useState<string>()
  const [valor, setValor] = useState("")
  const [data, setData] = useState<DataAstryx>()
  const [referencia, setReferencia] = useState("")
  const [motivo, setMotivo] = useState("")
  const [creditosExtra, setCreditosExtra] = useState("")
  const [motivoCreditos, setMotivoCreditos] = useState("")
  const [historico, setHistorico] = useState<Pix[]>()
  const [ocupado, setOcupado] = useState(false)
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean }>()
  const selecionado = linhas.find((linha) => linha.id === tenant)

  async function executar(acao: () => Promise<void>, texto: string) {
    setOcupado(true)
    setAviso(undefined)
    try {
      await acao()
      setAviso({ texto, erro: false })
      router.refresh()
    } catch (erro) {
      setAviso({ texto: erro instanceof Error ? erro.message : "Não foi possível concluir a operação.", erro: true })
    } finally {
      setOcupado(false)
    }
  }

  async function convidar() {
    const convite = await postar<{ caminho: string }>(ROTA, { nomeNegocio: nome, email })
    setLink(new URL(convite.caminho, window.location.origin).toString())
    setNome("")
    setEmail("")
  }

  async function consultarPix(id: string) {
    const { pagamentos } = await consultar<{ pagamentos: Pix[] }>(`${ROTA}/${id}`)
    setHistorico(pagamentos)
  }

  async function registrarPagamento() {
    if (!selecionado || !data) return
    const reais = valor.trim().replace(",", ".")
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(reais)) throw new Error("Informe o valor do Pix em reais, com até duas casas decimais.")
    await aplicarParcial(`${ROTA}/${selecionado.id}`, {
      acao: "pagamento", valorCentavos: Math.round(Number(reais) * 100), data, referencia,
    })
    setValor("")
    setReferencia("")
    setHistorico(undefined)
  }

  return <VStack gap={4}>
    <Heading level={2}>Piloto fechado</Heading>
    {aviso ? <Banner title={aviso.texto} status={aviso.erro ? "error" : "success"} collapsible={false} /> : null}
    <HStack gap={3} vAlign="end" wrap="wrap">
      <TextInput label="Nome do negócio" value={nome} onChange={setNome} />
      <TextInput label="E-mail do dono" type="email" value={email} onChange={setEmail} />
      <Button label="Gerar convite do piloto" isDisabled={ocupado || !nome.trim() || !email.trim()} onClick={() => void executar(convidar, "Convite gerado.")} />
    </HStack>
    {link ? <VStack gap={2}>
      <TextInput label="Link do convite" value={link} onChange={() => undefined} isReadOnly />
      <HStack><Button label="Copiar convite do piloto" variant="secondary" onClick={() => void executar(() => navigator.clipboard.writeText(link), "Link copiado.")} /></HStack>
    </VStack> : null}
    {linhas.some((linha) => linha.cortesia) ? (
      <Selector label="Negócio do piloto" isDisabled={ocupado} value={tenant} onChange={(id) => {
        setTenant(id ?? undefined)
        setStatus(undefined)
        setMotivo("")
        setHistorico(undefined)
      }} options={linhas.filter((linha) => linha.cortesia).map(({ id, nome, slug }) => ({ value: id, label: `${nome} (/${slug})` }))} />
    ) : null}
    {selecionado ? <VStack gap={3}>
      {selecionado.status !== "CANCELADO" ? <HStack gap={3} vAlign="end" wrap="wrap">
        <TextInput label="Motivo do suporte" value={motivo} onChange={setMotivo} />
        <Button label="Iniciar suporte por 30 minutos" variant="secondary" isDisabled={ocupado || motivo.trim().length < 5} onClick={() => {
          void executar(async () => {
            const { destino } = await postar<{ destino: string }>("/api/v1/plataforma/suporte", { tenantId: selecionado.id, motivo })
            router.push(destino)
          }, "Sessão de suporte iniciada.")
        }} />
      </HStack> : null}
      <HStack gap={3} vAlign="end" wrap="wrap">
        <Selector label="Status do negócio" value={status ?? selecionado.status} onChange={(v) => setStatus(v ?? undefined)} options={STATUS} />
        <Button label="Salvar status" variant="secondary" isDisabled={ocupado || !status || status === selecionado.status} onClick={() =>
          void executar(() => aplicarParcial(`${ROTA}/${selecionado.id}`, { acao: "status", status }), "Status atualizado.")
        } />
      </HStack>
      <HStack gap={3} vAlign="end" wrap="wrap">
        <TextInput label="Valor do Pix (R$)" inputMode="decimal" value={valor} onChange={setValor} />
        <DateInput label="Data do Pix" value={data} onChange={(v) => setData(v ?? undefined)} />
        <TextInput label="Referência do Pix" value={referencia} onChange={setReferencia} />
        <Button label="Registrar Pix do piloto" isDisabled={ocupado || !data || !valor.trim() || !referencia.trim()} onClick={() => void executar(registrarPagamento, "Pagamento registrado.")} />
      </HStack>
      <HStack>
        <Button label="Consultar Pix registrados" variant="secondary" isDisabled={ocupado} onClick={() =>
          void executar(() => consultarPix(selecionado.id), "Histórico atualizado.")
        } />
      </HStack>
      {historico ? <Table data={historico} columns={COLUNAS_PIX} idKey="id" emptyState={<Text>Nenhum Pix registrado.</Text>} /> : null}
      <HStack gap={3} vAlign="end" wrap="wrap">
        <TextInput label="Créditos extras do assistente" inputMode="numeric" value={creditosExtra} onChange={setCreditosExtra} />
        <TextInput label="Motivo dos créditos" value={motivoCreditos} onChange={setMotivoCreditos} />
        <Button
          label="Conceder créditos"
          variant="secondary"
          isDisabled={ocupado || !creditosExtra.trim() || motivoCreditos.trim().length < 5}
          onClick={() => void executar(async () => {
            const quantidade = Number(creditosExtra)
            if (!Number.isInteger(quantidade) || quantidade < 1) throw new Error("Informe uma quantidade inteira de créditos.")
            await postar(`/api/v1/plataforma/negocios/${selecionado.id}/creditos-assistente`, {
              quantidade,
              motivo: motivoCreditos,
            })
            setCreditosExtra("")
            setMotivoCreditos("")
          }, "Créditos concedidos.")}
        />
      </HStack>
    </VStack> : null}
  </VStack>
}
