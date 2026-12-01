"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@astryxdesign/core/Button"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { Link } from "@astryxdesign/core/Link"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { DOCUMENTOS_LEGAIS } from "@/lib/config/documentos-legais"

type Carrinho = { cardapioId: string; dataEntrega: string; itens: { cardapioItemId: string; quantidade: number }[] }

interface CheckoutPublicoProps {
  slug: string
  cardapioId: string
  aceitaEntrega: boolean
  aceitaRetirada: boolean
  termoPedido: string
  politicasComerciais?: string | null
}

export function CheckoutPublico({ slug, cardapioId, aceitaEntrega, aceitaRetirada, termoPedido, politicasComerciais }: CheckoutPublicoProps) {
  const router = useRouter()
  const [carrinho, setCarrinho] = useState<Carrinho | null>(null)
  const [erro, setErro] = useState("")
  const [nome, setNome] = useState("")
  const [telefone, setTelefone] = useState("")
  const [tipoEntrega, setTipoEntrega] = useState(aceitaRetirada ? "RETIRADA" : "ENTREGA")
  const [logradouro, setLogradouro] = useState("")
  const [numero, setNumero] = useState("")
  const [bairro, setBairro] = useState("")
  const [cidade, setCidade] = useState("")
  const [uf, setUf] = useState("")
  const [cep, setCep] = useState("")
  const [observacoes, setObservacoes] = useState("")
  const [consentimento, setConsentimento] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const chaveIdempotencia = useRef<string | null>(null)

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const valor = JSON.parse(sessionStorage.getItem(`pratio-carrinho-${slug}`) ?? "null")
        if (valor?.cardapioId === cardapioId) setCarrinho(valor)
      } catch {
        setCarrinho(null)
      }
    })
  }, [slug, cardapioId])

  async function enviar() {
    if (!carrinho) {
      setErro(`Seu ${termoPedido.toLowerCase()} está vazio. Volte ao cardápio e escolha os produtos.`)
      return
    }
    setOcupado(true)
    setErro("")
    const enderecoEntrega = tipoEntrega === "ENTREGA" ? { logradouro, numero, bairro, cidade, uf, cep } : null
    const payload = { ...carrinho, cardapioId, nome, telefone, tipoEntrega, enderecoEntrega, observacoes, consentimentoLgpd: consentimento }
    try {
      chaveIdempotencia.current ??= crypto.randomUUID() + crypto.randomUUID()
      const resposta = await fetch(`/api/public/${slug}/pedidos`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": chaveIdempotencia.current },
        body: JSON.stringify(payload),
      })
      const corpo = await resposta.json()
      if (!resposta.ok) throw new Error(corpo.erro?.mensagem ?? `Não foi possível registrar o ${termoPedido.toLowerCase()}.`)
      sessionStorage.removeItem(`pratio-carrinho-${slug}`)
      chaveIdempotencia.current = null
      router.push(`/${slug}/pedido/${corpo.pedido.publicToken}`)
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : `Falha ao enviar ${termoPedido.toLowerCase()}.`)
    } finally {
      setOcupado(false)
    }
  }

  if (!carrinho) return <Text>Carregando itens do {termoPedido.toLowerCase()}… Se não aparecer, volte ao cardápio e selecione os produtos novamente.</Text>

  return (
    <VStack gap={3}>
      <Text>Data de entrega/retirada: {carrinho.dataEntrega}</Text>
      <TextInput label="Nome" value={nome} onChange={setNome} isRequired autoComplete="name" />
      <TextInput label="Telefone com DDD" type="tel" value={telefone} onChange={setTelefone} isRequired autoComplete="tel" />
      <Selector label="Recebimento" value={tipoEntrega} onChange={(valor) => valor && setTipoEntrega(valor)} options={[...(aceitaRetirada ? [{ value: "RETIRADA", label: "Retirada" }] : []), ...(aceitaEntrega ? [{ value: "ENTREGA", label: "Entrega" }] : [])]} />
      {tipoEntrega === "ENTREGA" ? (
        <>
          <Heading level={2}>Endereço</Heading>
          <TextInput label="Rua" value={logradouro} onChange={setLogradouro} isRequired />
          <TextInput label="Número" value={numero} onChange={setNumero} />
          <TextInput label="Bairro" value={bairro} onChange={setBairro} isRequired />
          <TextInput label="Cidade" value={cidade} onChange={setCidade} isRequired />
          <TextInput label="UF" value={uf} onChange={setUf} isRequired />
          <TextInput label="CEP" value={cep} onChange={setCep} />
        </>
      ) : null}
      <TextArea label="Observações" value={observacoes} onChange={setObservacoes} maxLength={500} />
      {politicasComerciais ? <Text type="supporting">{politicasComerciais}</Text> : null}
      <CheckboxInput label={`Aceito o uso dos meus dados para registrar e acompanhar este ${termoPedido.toLowerCase()}.`} value={consentimento} onChange={setConsentimento} />
      <Text type="supporting" color="secondary">
        Tratamento de dados conforme a{" "}
        <Link href={DOCUMENTOS_LEGAIS.urlPrivacidade} type="supporting">
          Política de Privacidade ({DOCUMENTOS_LEGAIS.versaoPrivacidade})
        </Link>{" "}
        e os{" "}
        <Link href={DOCUMENTOS_LEGAIS.urlTermos} type="supporting">
          Termos de Uso ({DOCUMENTOS_LEGAIS.versaoTermos})
        </Link>
        .
      </Text>
      {erro ? <Text>{erro}</Text> : null}
      <Button label={ocupado ? "Enviando…" : `Confirmar ${termoPedido.toLowerCase()}`} variant="primary" isDisabled={ocupado || !nome.trim() || !telefone.trim() || !consentimento || (tipoEntrega === "ENTREGA" && (!logradouro || !bairro || !cidade || uf.length !== 2))} onClick={() => void enviar()} />
    </VStack>
  )
}
