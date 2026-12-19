"use client"

import { VStack } from "@astryxdesign/core/VStack"

import { CartaoFocoProduto } from "./cartao-foco-produto"
import type { ItemDoModoFoco } from "./tipos"

export function CartoesDoModoFoco({
  itens,
  ocupados,
  erros,
  tentativas,
  somenteLeitura,
  aoAlterar,
  aoAbrirFicha,
}: {
  itens: ItemDoModoFoco[]
  ocupados: Record<string, boolean>
  erros: Record<string, string | null>
  tentativas: Record<string, number>
  somenteLeitura: boolean
  aoAlterar: (produtoId: string, proxima: number) => void
  aoAbrirFicha: (produtoId: string) => void
}) {
  return (
    <VStack gap={4}>
      {itens.map((item) => (
        <CartaoFocoProduto
          key={item.produtoId}
          nome={item.nome}
          quantidadePlanejada={item.quantidadePlanejada}
          quantidadeProduzida={item.quantidadeProduzida}
          ocupado={Boolean(ocupados[item.produtoId])}
          somenteLeitura={somenteLeitura}
          erro={erros[item.produtoId] ?? null}
          onAlterar={(proxima) => aoAlterar(item.produtoId, proxima)}
          onFicha={() => aoAbrirFicha(item.produtoId)}
          onTentarDeNovo={() => aoAlterar(item.produtoId, tentativas[item.produtoId] ?? item.quantidadeProduzida)}
        />
      ))}
    </VStack>
  )
}
