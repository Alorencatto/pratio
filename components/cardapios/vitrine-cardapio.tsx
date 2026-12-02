"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { ROTULO_SELO, type SeloComercial } from "@/lib/domain/selos-nutricionais"
import { LogoDoNegocio } from "@/components/marca/logo-do-negocio"
import { VitrineSeletorQuantidade } from "./vitrine-seletor-quantidade"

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
  nutricao?: { selos: SeloComercial[]; nutrientes: Array<{ chave: string; nome: string; valor: string | null; unidade: string; estado: string }> } | null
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
                    Pedidos para {cardapio.dataInicio} a {cardapio.dataFim}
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
                  {produto.nutricao?.selos.map((selo) => <Badge key={selo} label={ROTULO_SELO[selo]} variant="info" />)}
                  {produto.nutricao ? <Text type="supporting">{produto.nutricao.nutrientes.filter((item) => ["calorias", "proteinas", "carboidratos", "gorduras"].includes(item.chave) && item.estado === "CONHECIDO").map((item) => `${item.nome} ${item.valor} ${item.unidade.toLowerCase()}`).join(" · ")}</Text> : null}
                  {produto.esgotado ? <Text>Produto esgotado para esta data.</Text> : (
                    <VStack gap={1}>
                      <Text size="sm" weight="semibold">
                        Quantidade de {produto.nome}
                      </Text>
                      <VitrineSeletorQuantidade
                        quantidade={quantidades[produto.cardapioItemId] ?? 0}
                        onChange={(valor) => setQuantidades({ ...quantidades, [produto.cardapioItemId]: valor })}
                        max={produto.restantes ?? 999}
                      />
                    </VStack>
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
