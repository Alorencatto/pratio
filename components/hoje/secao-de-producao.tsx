"use client"

import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { DialogoRegistrarPerda } from "@/components/estoque/dialogo-registrar-perda"

import { MarcacaoProduzido } from "@/components/producao/marcacao-produzido"
import type { ISODateString } from "@/lib/domain/datas"
import { descreverEmbalagens, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import { rotuloDoMotivo } from "@/lib/domain/lista-compras"
import { formatarReais } from "@/lib/domain/rotulos"
import type { PainelDeProducao } from "@/lib/services/hoje"

import { SecaoDoPainel } from "./secao-do-painel"

const quantidade = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** "O que produzir": necessidade planejada; com RF-509, marca quantidade sem Estoque. */
export function SecaoDeProducao({
  producao,
  data,
}: {
  producao: PainelDeProducao
  data: ISODateString
}) {
  const [perdaAberta, setPerdaAberta] = useState(false)
  const alvosPerda = producao.compras.map((c) => ({
    tipo: "INSUMO" as const,
    id: c.insumoId,
    nome: c.nome,
    unidade: c.unidade,
  }))
  const comEstoque = !producao.podeMarcarProducao

  return (
    <SecaoDoPainel
      titulo="Produzir"
      apoio="Necessidade planejada pelos pedidos confirmados, em produção ou prontos."
    >
      {producao.produtos.length === 0 ? (
        <EmptyState isCompact title="Nada para produzir" description="Nenhum pedido confirmado para esta data." />
      ) : producao.podeMarcarProducao ? (
        <VStack gap={3}>
          {producao.produtos.map((produto) => (
            <VStack key={produto.produtoId} gap={2}>
              <Text weight="semibold">
                {produto.nome} · planejado {quantidade.format(produto.quantidade)} un
              </Text>
              <MarcacaoProduzido
                data={data}
                produtoId={produto.produtoId}
                nome={produto.nome}
                quantidadePlanejada={produto.quantidade}
                quantidadeInicial={produto.quantidadeProduzida ?? 0}
                onAtualizado={() => undefined}
              />
            </VStack>
          ))}
        </VStack>
      ) : (
        <VStack gap={3}>
          <List hasDividers density="compact">
            {producao.produtos.map((produto) => (
              <ListItem
                key={produto.produtoId}
                label={produto.nome}
                endContent={<Text weight="semibold">{quantidade.format(produto.quantidade)} un</Text>}
              />
            ))}
          </List>
          {comEstoque && alvosPerda.length > 0 ? (
            <HStack>
              <Button
                label="Registrar perda"
                variant="secondary"
                size="md"
                onClick={() => setPerdaAberta(true)}
              />
            </HStack>
          ) : null}
        </VStack>
      )}
      <DialogoRegistrarPerda
        aberto={perdaAberta}
        alvos={alvosPerda}
        aoFechar={() => setPerdaAberta(false)}
      />
    </SecaoDoPainel>
  )
}

/**
 * "O que comprar": insumos e embalagens inteiras da produção do dia; custo só para Dono e Gerente.
 * A geração da lista fica na ação rápida do Hoje, para não repetir o botão em duas seções.
 */
export function SecaoDeCompras({ producao }: { producao: PainelDeProducao }) {
  const restantes = producao.totalDeInsumos - producao.compras.length
  return (
    <SecaoDoPainel
      titulo="Comprar"
      apoio={
        producao.custoEstimadoCentavos === undefined
          ? "Compras para o dia e reposição do estoque mínimo."
          : `Compras do dia · total ${formatarReais(producao.custoEstimadoCentavos)} · produção ${formatarReais(producao.custoProducaoCentavos ?? 0)} · reposição do mínimo ${formatarReais(producao.custoReposicaoCentavos ?? 0)}. Embalagens compartilhadas são atribuídas primeiro à produção.`
      }
    >
      {producao.compras.length === 0 ? (
        <EmptyState isCompact title="Nada para comprar" description="Sem necessidade de insumos para esta data." />
      ) : (
        <List hasDividers density="compact">
          {producao.compras.map((compra) => (
            <ListItem
              key={compra.insumoId}
              label={compra.nome}
              description={<Text type="supporting">{`${rotuloDoMotivo(compra.motivo)} · ${compra.embalagens} ${compra.embalagens === 1 ? "embalagem" : "embalagens"} · ${descreverEmbalagens({
                embalagens: compra.embalagens,
                embalagem: { quantidade: compra.embalagemQuantidade },
                unidade: compra.unidade,
              })}`}</Text>}
              endContent={
                <Text weight="semibold">{formatarQuantidade(compra.quantidadeNecessaria, compra.unidade)}</Text>
              }
            />
          ))}
        </List>
      )}
      {restantes > 0 ? (
        <Text color="secondary">{`E mais ${restantes} ${restantes === 1 ? "insumo" : "insumos"} na lista completa.`}</Text>
      ) : null}
    </SecaoDoPainel>
  )
}
