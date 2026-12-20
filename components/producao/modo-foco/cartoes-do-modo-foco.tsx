"use client"

import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { DialogoRegistrarPerda } from "@/components/estoque/dialogo-registrar-perda"

import { CartaoFocoProduto } from "./cartao-foco-produto"
import type { ItemDoModoFoco } from "./tipos"

export function CartoesDoModoFoco({
  itens,
  ocupados,
  erros,
  tentativas,
  somenteLeitura,
  comEstoque,
  aoAlterar,
  aoAbrirFicha,
}: {
  itens: ItemDoModoFoco[]
  ocupados: Record<string, boolean>
  erros: Record<string, string | null>
  tentativas: Record<string, number>
  somenteLeitura: boolean
  comEstoque: boolean
  aoAlterar: (produtoId: string, proxima: number) => void
  aoAbrirFicha: (produtoId: string) => void
}) {
  const [perdaProdutoId, setPerdaProdutoId] = useState<string | null>(null)
  const itemDaPerda = itens.find((item) => item.produtoId === perdaProdutoId)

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
          onPerda={comEstoque && item.estocavel ? () => setPerdaProdutoId(item.produtoId) : undefined}
          onTentarDeNovo={() => aoAlterar(item.produtoId, tentativas[item.produtoId] ?? item.quantidadeProduzida)}
        />
      ))}
      {itemDaPerda ? (
        <DialogoRegistrarPerda
          key={itemDaPerda.produtoId}
          aberto
          alvos={[{ tipo: "PRODUTO", id: itemDaPerda.produtoId, nome: itemDaPerda.nome, unidade: "UN" }]}
          aoFechar={() => setPerdaProdutoId(null)}
        />
      ) : null}
    </VStack>
  )
}
