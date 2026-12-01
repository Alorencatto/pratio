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

import { ErroApi, postar } from "@/lib/http/cliente"

interface RespostaConvite {
  tenant: { id: string; nome: string; slug: string }
  linkConvite: string
  expiraEm: string
}

const OPCOES_TIPO = [
  { value: "MARMITA_FIT", label: "Marmita fit" },
  { value: "MARMITA_TRADICIONAL", label: "Marmita tradicional" },
  { value: "DOCERIA", label: "Doceria" },
  { value: "OUTRO", label: "Outro" },
]

const OPCOES_PLANO = [
  { value: "pro", label: "Pro (cortesia piloto)" },
  { value: "essencial", label: "Essencial (cortesia piloto)" },
  { value: "gratis", label: "Grátis" },
]

export function DialogoConvidarPiloto({ onCriado }: { onCriado: () => void }) {
  const [aberto, setAberto] = useState(false)
  const [nomeNegocio, setNomeNegocio] = useState("")
  const [emailDono, setEmailDono] = useState("")
  const [slug, setSlug] = useState("")
  const [tipoOperacao, setTipoOperacao] = useState("MARMITA_FIT")
  const [planoCodigo, setPlanoCodigo] = useState("pro")
  const [observacao, setObservacao] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState("")
  const [criado, setCriado] = useState<RespostaConvite | null>(null)

  function abrir() {
    setNomeNegocio("")
    setEmailDono("")
    setSlug("")
    setTipoOperacao("MARMITA_FIT")
    setPlanoCodigo("pro")
    setObservacao("")
    setErro("")
    setCriado(null)
    setAberto(true)
  }

  async function enviar() {
    setErro("")
    setEnviando(true)
    try {
      const res = await postar<RespostaConvite>("/api/v1/admin/tenants", {
        nomeNegocio,
        emailDono,
        slug: slug.trim() || undefined,
        tipoOperacao,
        planoCodigo,
        observacao: observacao.trim() || undefined,
      })
      setCriado(res)
      onCriado()
    } catch (e) {
      setErro(e instanceof ErroApi ? e.message : "Não foi possível criar o convite.")
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Button label="Convidar produtor (cortesia)" variant="primary" onClick={abrir} />
      <Dialog
        isOpen={aberto}
        onOpenChange={(proximo) => {
          if (!proximo && !enviando) setAberto(false)
        }}
        purpose="form"
      >
        <VStack gap={4}>
          <Heading level={2}>Convidar negócio para o piloto</Heading>
          {criado ? (
            <VStack gap={3}>
              <Banner
                status="success"
                title={`Negócio "${criado.tenant.nome}" criado em cortesia`}
                description="Compartilhe o link abaixo com o produtor para definir a senha e entrar."
                collapsible={false}
              />
              <TextInput label="Link de convite (válido por 7 dias)" value={criado.linkConvite} onChange={() => undefined} isReadOnly />
              <HStack gap={2} hAlign="end">
                <Button label="Fechar" variant="primary" onClick={() => setAberto(false)} />
              </HStack>
            </VStack>
          ) : (
            <VStack gap={3}>
              {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
              <TextInput label="Nome do negócio" value={nomeNegocio} onChange={setNomeNegocio} isRequired />
              <TextInput label="E-mail do dono" type="email" value={emailDono} onChange={setEmailDono} isRequired />
              <TextInput label="Endereço (slug opcional)" value={slug} onChange={setSlug} />
              <Selector
                label="Tipo de operação"
                value={tipoOperacao}
                onChange={(v) => setTipoOperacao(v ?? "OUTRO")}
                options={OPCOES_TIPO}
              />
              <Selector
                label="Plano de cortesia"
                value={planoCodigo}
                onChange={(v) => setPlanoCodigo(v ?? "pro")}
                options={OPCOES_PLANO}
              />
              <TextInput label="Observação interna (opcional)" value={observacao} onChange={setObservacao} />
              <Text size="sm" color="secondary">
                A assinatura será criada com status CORTESIA e o convite será auditado.
              </Text>
              <HStack gap={2} hAlign="end">
                <Button label="Cancelar" variant="secondary" isDisabled={enviando} onClick={() => setAberto(false)} />
                <Button
                  label="Criar convite"
                  variant="primary"
                  isLoading={enviando}
                  isDisabled={nomeNegocio.trim().length < 2 || !emailDono.includes("@")}
                  onClick={enviar}
                />
              </HStack>
            </VStack>
          )}
        </VStack>
      </Dialog>
    </>
  )
}
