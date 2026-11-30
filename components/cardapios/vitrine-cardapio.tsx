"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { DateInput } from "@astryxdesign/core/DateInput"
import { NumberInput } from "@astryxdesign/core/NumberInput"

type Produto = { cardapioItemId: string; produtoId: string; nome: string; descricao?: string | null; unidade: string; precoCentavos: number; limiteQuantidade?: number | null; restantes?: number | null; esgotado?: boolean }
type Cardapio = { id: string; titulo: string; tipo: string; dataInicio: string; dataFim: string; dataInicial: string; corteEm: string | null; mensagemTopo: string | null; itens: Produto[] } | null

function hoje() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}` }
function dinheiro(centavos: number) { return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100) }

export function VitrineCardapio({ slug, negocio, cardapio }: { slug: string; negocio: { nome: string; descricao: string | null; whatsapp: string | null; aceitaRetirada: boolean; aceitaEntrega: boolean; pedidoMinimoCentavos: number; taxaEntregaPadraoCentavos: number }; cardapio: Cardapio }) {
  const [data, setData] = useState(cardapio?.dataInicial ?? hoje())
  const [disponiveis, setDisponiveis] = useState<Produto[]>(cardapio?.itens ?? [])
  const [quantidades, setQuantidades] = useState<Record<string, number>>({})
  const router = useRouter()
  const [erro, setErro] = useState("")
  async function alterarData(valor: string) {
    setData(valor); setErro(""); setQuantidades({})
    const resposta = await fetch(`/api/public/${slug}/disponibilidade?data=${encodeURIComponent(valor)}`)
    const corpo = await resposta.json()
    if (!resposta.ok) { setDisponiveis([]); setErro(corpo.erro?.mensagem ?? "Não há cardápio para esta data."); return }
    setDisponiveis(corpo.itens)
  }
  const selecionados = disponiveis.map((p) => ({ ...p, quantidade: quantidades[p.cardapioItemId] ?? 0 })).filter((p) => p.quantidade > 0)
  const subtotal = selecionados.reduce((s, p) => s + p.precoCentavos * p.quantidade, 0)
  return <main>
    <VStack gap={5}>
      <Card><VStack gap={2}><Heading level={1}>{negocio.nome}</Heading>{negocio.descricao ? <Text>{negocio.descricao}</Text> : null}{cardapio ? <><Heading level={2}>{cardapio.titulo}</Heading>{cardapio.mensagemTopo ? <Text>{cardapio.mensagemTopo}</Text> : null}<Text type="supporting">Pedidos para {cardapio.dataInicio} a {cardapio.dataFim}</Text></> : <Text>Este negócio ainda não publicou um cardápio.</Text>}</VStack></Card>
      {cardapio ? <>
        <DateInput label="Data do pedido" value={data as `${number}${number}${number}${number}-${number}${number}-${number}${number}`} min={cardapio.dataInicial as `${number}${number}${number}${number}-${number}${number}-${number}${number}`} max={cardapio.dataFim as `${number}${number}${number}${number}-${number}${number}-${number}${number}`} onChange={(valor) => { if (valor) void alterarData(valor) }} presentation="adaptive-bottom-sheet" />
        {disponiveis.map((p) => <Card key={p.cardapioItemId}><VStack gap={2}><Heading level={3}>{p.nome}</Heading>{p.descricao ? <Text>{p.descricao}</Text> : null}<Text>{dinheiro(p.precoCentavos)} / {p.unidade}</Text>{p.esgotado ? <Text>Produto esgotado para esta data.</Text> : <NumberInput label={`Quantidade de ${p.nome}`} min={0} max={p.restantes ?? 999} isDisabled={p.esgotado} isIntegerOnly value={quantidades[p.cardapioItemId] ?? 0} onChange={(valor) => setQuantidades({ ...quantidades, [p.cardapioItemId]: Math.max(0, valor ?? 0) })} />}</VStack></Card>)}
        {erro ? <Text>{erro}</Text> : null}
        <Card><VStack gap={2}><Heading level={2}>Seu pedido</Heading><Text>{selecionados.length} produto(s) · {dinheiro(subtotal)}</Text>{subtotal < negocio.pedidoMinimoCentavos ? <Text>Pedido mínimo: {dinheiro(negocio.pedidoMinimoCentavos)}</Text> : null}<Button label="Continuar para checkout" variant="primary" isDisabled={!selecionados.length || subtotal < negocio.pedidoMinimoCentavos} onClick={() => { sessionStorage.setItem(`pratio-carrinho-${slug}`, JSON.stringify({ cardapioId: cardapio.id, dataEntrega: data, itens: selecionados.map(({ cardapioItemId, quantidade }) => ({ cardapioItemId, quantidade })) })); router.push(`/${slug}/checkout`) }} /></VStack></Card>
      </> : null}
      {negocio.whatsapp ? <Text type="supporting">Dúvidas? Entre em contato pelo WhatsApp.</Text> : null}
    </VStack>
  </main>
}
