"use client"

import { calcularSinal } from "@/lib/domain/sinal-do-pedido"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { Link } from "@astryxdesign/core/Link"
import { List, ListItem } from "@astryxdesign/core/List"
import { Selector } from "@astryxdesign/core/Selector"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"

import { formatarReais } from "@/lib/domain/rotulos"

type Carrinho = {
  cardapioId: string
  dataEntrega: string
  itens: { cardapioItemId: string; quantidade: number }[]
}

interface ItemCardapioPreco {
  cardapioItemId: string
  nome: string
  precoCentavos: number
}

interface CheckoutPublicoProps {
  sinalPercentual?: number
  slug: string
  cardapioId: string
  aceitaEntrega: boolean
  aceitaRetirada: boolean
  taxaEntregaPadraoCentavos: number
  itensCardapio: ItemCardapioPreco[]
  termoPedido: string
  politicasComerciais?: string | null
}

export function CheckoutPublico({
  slug,
  sinalPercentual = 0,
  cardapioId,
  aceitaEntrega,
  aceitaRetirada,
  taxaEntregaPadraoCentavos,
  itensCardapio,
  termoPedido,
  politicasComerciais,
}: CheckoutPublicoProps) {
  const router = useRouter()
  const [carrinho, setCarrinho] = useState<Carrinho | null>(null)
  const [erro, setErro] = useState("")
  const [nome, setNome] = useState("")
  const [telefone, setTelefone] = useState("")
  const [tipoEntrega, setTipoEntrega] = useState(aceitaRetirada ? "RETIRADA" : "ENTREGA")
  const [logradouro, setLogradouro] = useState("")
  const [numero, setNumero] = useState("")
  const [complemento, setComplemento] = useState("")
  const [bairro, setBairro] = useState("")
  const [cidade, setCidade] = useState("")
  const [uf, setUf] = useState("")
  const [cep, setCep] = useState("")
  const [observacoes, setObservacoes] = useState("")
  const [consentimento, setConsentimento] = useState(false)
  const [aceitaMarketing, setAceitaMarketing] = useState(false)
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
    const enderecoEntrega =
      tipoEntrega === "ENTREGA"
        ? {
            logradouro,
            numero: numero || undefined,
            complemento: complemento || undefined,
            bairro,
            cidade,
            uf,
            cep: cep || undefined,
          }
        : null
    const payload = {
      ...carrinho,
      cardapioId,
      nome,
      telefone,
      tipoEntrega,
      enderecoEntrega,
      observacoes: observacoes || undefined,
      consentimentoLgpd: consentimento,
      aceitaMarketing,
    }
    try {
      chaveIdempotencia.current ??= crypto.randomUUID() + crypto.randomUUID()
      const resposta = await fetch(`/api/public/${slug}/pedidos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": chaveIdempotencia.current,
        },
        body: JSON.stringify(payload),
      })
      const corpo = await resposta.json()
      if (!resposta.ok) {
        throw new Error(
          corpo.error ??
            corpo.erro?.mensagem ??
            `Não foi possível registrar o ${termoPedido.toLowerCase()}.`,
        )
      }
      sessionStorage.removeItem(`pratio-carrinho-${slug}`)
      chaveIdempotencia.current = null
      router.push(`/${slug}/pedido/${corpo.pedido.publicToken}`)
    } catch (falha) {
      setErro(
        falha instanceof Error ? falha.message : `Falha ao enviar ${termoPedido.toLowerCase()}.`,
      )
    } finally {
      setOcupado(false)
    }
  }

  if (!carrinho) {
    return (
      <Text>
        Carregando itens do {termoPedido.toLowerCase()}… Se não aparecer, volte ao cardápio e
        selecione os produtos novamente.
      </Text>
    )
  }

  const mapaItens = new Map(itensCardapio.map((i) => [i.cardapioItemId, i]))
  const subtotalCentavos = carrinho.itens.reduce((soma, linha) => {
    const item = mapaItens.get(linha.cardapioItemId)
    return soma + (item?.precoCentavos ?? 0) * linha.quantidade
  }, 0)
  const taxaEntregaCentavos = tipoEntrega === "ENTREGA" ? taxaEntregaPadraoCentavos : 0
  const totalCentavos = subtotalCentavos + taxaEntregaCentavos
  const sinal = calcularSinal(totalCentavos, sinalPercentual)

  return (
    <VStack gap={4}>
      <Text>Data de entrega/retirada: {carrinho.dataEntrega}</Text>

      <TextInput 
        label="Seu nome completo" 
        value={nome} 
        onChange={setNome} 
        isRequired 
        autoComplete="name"
        description="Como você gostaria de ser chamado"
      />
      <TextInput
        label="WhatsApp (com DDD)"
        type="tel"
        inputMode="tel"
        value={telefone}
        onChange={setTelefone}
        isRequired
        autoComplete="tel"
        description="Exemplo: (11) 99999-9999"
      />
      <Selector
        label="Recebimento"
        value={tipoEntrega}
        onChange={(valor) => valor && setTipoEntrega(valor)}
        options={[
          ...(aceitaRetirada ? [{ value: "RETIRADA", label: "Retirada (sem taxa)" }] : []),
          ...(aceitaEntrega
            ? [
                {
                  value: "ENTREGA",
                  label:
                    taxaEntregaPadraoCentavos > 0
                      ? `Entrega (${formatarReais(taxaEntregaPadraoCentavos)})`
                      : "Entrega (grátis)",
                },
              ]
            : []),
        ]}
      />

      {tipoEntrega === "ENTREGA" ? (
        <VStack gap={3}>
          <Heading level={2}>Endereço de entrega</Heading>
          <TextInput 
            label="Rua/Avenida" 
            value={logradouro} 
            onChange={setLogradouro} 
            isRequired 
            autoComplete="address-line1"
          />
          <TextInput 
            label="Número" 
            value={numero} 
            onChange={setNumero}
            inputMode="numeric"
          />
          <TextInput 
            label="Complemento (opcional)" 
            value={complemento} 
            onChange={setComplemento}
            autoComplete="address-line2"
            description="Apto, bloco, casa, etc"
          />
          <TextInput 
            label="Bairro" 
            value={bairro} 
            onChange={setBairro} 
            isRequired
          />
          <TextInput 
            label="Cidade" 
            value={cidade} 
            onChange={setCidade} 
            isRequired
            autoComplete="address-level2"
          />
          <TextInput 
            label="UF" 
            value={uf} 
            onChange={setUf} 
            isRequired
            autoComplete="address-level1"
            description="Sigla do estado (SP, RJ, etc)"
          />
          <TextInput 
            label="CEP" 
            value={cep} 
            onChange={setCep}
            inputMode="numeric"
            autoComplete="postal-code"
            description="Somente números"
          />
        </VStack>
      ) : null}

      <TextArea label="Observações" value={observacoes} onChange={setObservacoes} maxLength={500} />

      <Card>
        <VStack gap={2}>
          <Heading level={2}>Resumo do {termoPedido.toLowerCase()}</Heading>
          <List hasDividers density="compact">
            {carrinho.itens.map((linha) => {
              const item = mapaItens.get(linha.cardapioItemId)
              return (
                <ListItem
                  key={linha.cardapioItemId}
                  label={`${linha.quantidade} × ${item?.nome ?? "Item"}`}
                  endContent={
                    <Text>
                      {formatarReais((item?.precoCentavos ?? 0) * linha.quantidade)}
                    </Text>
                  }
                />
              )
            })}
          </List>
          <Text>Subtotal: {formatarReais(subtotalCentavos)}</Text>
          {tipoEntrega === "ENTREGA" ? (
            <Text>
              Taxa de entrega:{" "}
              {taxaEntregaCentavos > 0 ? formatarReais(taxaEntregaCentavos) : "Grátis"}
            </Text>
          ) : null}
          <Heading level={3}>Total: {formatarReais(totalCentavos)}</Heading>
          {sinal > 0 ? <Text>Sinal ({sinalPercentual}%): {formatarReais(sinal)} · Saldo após o sinal: {formatarReais(totalCentavos - sinal)}</Text> : null}
        </VStack>
      </Card>

      {politicasComerciais ? (
        <Card>
          <VStack gap={1}>
            <Heading level={3}>Políticas do negócio</Heading>
            <Text type="supporting">{politicasComerciais}</Text>
          </VStack>
        </Card>
      ) : null}

      <VStack gap={2}>
        <Text type="supporting">
          Seus dados serão usados exclusivamente para registrar, preparar e acompanhar este{" "}
          {termoPedido.toLowerCase()}. Consulte os{" "}
          <Link href="/termos" target="_blank">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link href="/privacidade" target="_blank">
            Política de Privacidade (LGPD)
          </Link>
          .
        </Text>
        <CheckboxInput
          label={`Aceito o uso dos meus dados para registrar e acompanhar este ${termoPedido.toLowerCase()}.`}
          value={consentimento}
          onChange={setConsentimento}
        />
        <CheckboxInput
          label="Quero receber novidades e cardápios deste negócio (opcional)."
          value={aceitaMarketing}
          onChange={setAceitaMarketing}
        />
      </VStack>

      {erro ? (
        <Banner
          status="error"
          title="Não foi possível confirmar"
          description={erro}
          collapsible={false}
        />
      ) : null}

      <Button
        label={ocupado ? "Enviando…" : `Confirmar ${termoPedido.toLowerCase()}`}
        variant="primary"
        isDisabled={
          ocupado ||
          !nome.trim() ||
          !telefone.trim() ||
          !consentimento ||
          (tipoEntrega === "ENTREGA" && (!logradouro || !bairro || !cidade || uf.trim().length !== 2))
        }
        onClick={() => void enviar()}
      />
    </VStack>
  )
}
