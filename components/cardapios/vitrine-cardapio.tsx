"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { LogoDoNegocio } from "@/components/marca/logo-do-negocio"
import { dataAmigavel } from "@/lib/domain/rotulos"

type Produto = {
  cardapioItemId: string
  produtoId: string
  nome: string
  descricao?: string | null
  unidade: string
  precoCentavos: number
  limiteQuantidade?: number | null
  restantes?: number | null
  esgotado?: boolean
}
type Cardapio = {
  id: string
  titulo: string
  tipo: string
  dataInicio: string
  dataFim: string
  dataInicial: string
  corteEm: string | null
  mensagemTopo: string | null
  itens: Produto[]
} | null
type TermosDaVitrine = { cardapio: { singular: string; plural: string }; produto: { singular: string; plural: string }; pedido: { singular: string; plural: string } }
type NegocioDaVitrine = {
  nome: string
  descricao: string | null
  logoUrl: string | null
  whatsapp: string | null
  aceitaRetirada: boolean
  aceitaEntrega: boolean
  pedidoMinimoCentavos: number
  taxaEntregaPadraoCentavos: number
  termos: TermosDaVitrine
}

function hoje() {
  const data = new Date()
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`
}

function dinheiro(centavos: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100)
}

export function VitrineCardapio({ slug, negocio, cardapio }: { slug: string; negocio: NegocioDaVitrine; cardapio: Cardapio }) {
  const [data, setData] = useState(cardapio?.dataInicial ?? hoje())
  const [disponiveis, setDisponiveis] = useState<Produto[]>(cardapio?.itens ?? [])
  const [quantidades, setQuantidades] = useState<Record<string, number>>({})
  const [erro, setErro] = useState("")
  const router = useRouter()

  async function alterarData(valor: string) {
    setData(valor)
    setErro("")
    setQuantidades({})
    const resposta = await fetch(`/api/public/${slug}/disponibilidade?data=${encodeURIComponent(valor)}`)
    const corpo = await resposta.json()
    if (!resposta.ok) {
      setDisponiveis([])
      setErro(corpo.erro?.mensagem ?? `Não há ${negocio.termos.cardapio.singular.toLowerCase()} para esta data.`)
      return
    }
    setDisponiveis(corpo.itens)
  }

  const selecionados = disponiveis
    .map((produto) => ({ ...produto, quantidade: quantidades[produto.cardapioItemId] ?? 0 }))
    .filter((produto) => produto.quantidade > 0)
  const subtotal = selecionados.reduce((soma, produto) => soma + produto.precoCentavos * produto.quantidade, 0)

  return (
    <main>
      <VStack gap={5}>
        <Card>
          <HStack gap={3} vAlign="center">
            <LogoDoNegocio nome={negocio.nome} logoUrl={negocio.logoUrl} tamanho="lg" />
            <VStack gap={2}>
              <Heading level={1}>{negocio.nome}</Heading>
              {negocio.descricao ? <Text>{negocio.descricao}</Text> : null}
              {cardapio ? (
                <>
                  <Heading level={2}>{cardapio.titulo}</Heading>
                  {cardapio.mensagemTopo ? <Text>{cardapio.mensagemTopo}</Text> : null}
                  <Text type="supporting">
                    Pedidos para {dataAmigavel(cardapio.dataInicio as string, hoje())} a {dataAmigavel(cardapio.dataFim as string, hoje())}
                  </Text>
                </>
              ) : <Text>Este negócio ainda não publicou um {negocio.termos.cardapio.singular.toLowerCase()}.</Text>}
            </VStack>
          </HStack>
        </Card>
        {cardapio ? (
          <>
            <DateInput
              label={`Data do ${negocio.termos.pedido.singular.toLowerCase()}`}
              value={data as `${number}${number}${number}${number}-${number}${number}-${number}${number}`}
              min={cardapio.dataInicial as `${number}${number}${number}${number}-${number}${number}-${number}${number}`}
              max={cardapio.dataFim as `${number}${number}${number}${number}-${number}${number}-${number}${number}`}
              onChange={(valor) => { if (valor) void alterarData(valor) }}
              presentation="adaptive-bottom-sheet"
            />
            {disponiveis.map((produto) => (
              <Card key={produto.cardapioItemId}>
                <VStack gap={2}>
                  <Heading level={3}>{produto.nome}</Heading>
                  {produto.descricao ? <Text>{produto.descricao}</Text> : null}
                  <Text>{dinheiro(produto.precoCentavos)} / {produto.unidade}</Text>
                  {produto.esgotado ? <Text>Produto esgotado para esta data.</Text> : (
                    <NumberInput
                      label={`Quantidade de ${produto.nome}`}
                      min={0}
                      max={produto.restantes ?? 999}
                      isDisabled={produto.esgotado}
                      isIntegerOnly
                      value={quantidades[produto.cardapioItemId] ?? 0}
                      onChange={(valor) => setQuantidades({ ...quantidades, [produto.cardapioItemId]: Math.max(0, valor ?? 0) })}
                    />
                  )}
                </VStack>
              </Card>
            ))}
            {erro ? <Text>{erro}</Text> : null}
            <Card>
              <VStack gap={2}>
                <Heading level={2}>Seu {negocio.termos.pedido.singular.toLowerCase()}</Heading>
                <Text>{selecionados.length} produto(s) · {dinheiro(subtotal)}</Text>
                {subtotal < negocio.pedidoMinimoCentavos ? <Text>Pedido mínimo: {dinheiro(negocio.pedidoMinimoCentavos)}</Text> : null}
                <Button
                  label="Continuar para checkout"
                  variant="primary"
                  isDisabled={!selecionados.length || subtotal < negocio.pedidoMinimoCentavos}
                  onClick={() => {
                    sessionStorage.setItem(`pratio-carrinho-${slug}`, JSON.stringify({ cardapioId: cardapio.id, dataEntrega: data, itens: selecionados.map(({ cardapioItemId, quantidade }) => ({ cardapioItemId, quantidade })) }))
                    router.push(`/${slug}/checkout`)
                  }}
                />
              </VStack>
            </Card>
          </>
        ) : null}
        {negocio.whatsapp ? <Text type="supporting">Dúvidas? Entre em contato pelo WhatsApp.</Text> : null}
      </VStack>
    </main>
  )
}
