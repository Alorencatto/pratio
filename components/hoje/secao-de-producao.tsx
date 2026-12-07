"use client"

import { EmptyState } from "@astryxdesign/core/EmptyState"
import { List, ListItem } from "@astryxdesign/core/List"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { MarcacaoProduzido } from "@/components/producao/marcacao-produzido"
import type { ISODateString } from "@/lib/domain/datas"
import { descreverEmbalagens, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import type { MotivoDaCompra } from "@/lib/domain/lista-compras"
import { formatarReais } from "@/lib/domain/rotulos"
import type { PainelDeProducao } from "@/lib/services/hoje"

import { SecaoDoPainel } from "./secao-do-painel"

const quantidade = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** #140: texto do motivo da compra. */
function textoDoMotivo(motivo: MotivoDaCompra): string | null {
  if (motivo === "reposicao_minimo") return "reposição do mínimo"
  if (motivo === "producao_e_reposicao") return "produção + reposição do mínimo"
  return null
}

/** "O que produzir": necessidade planejada; com RF-509, marca quantidade sem Estoque. */
export function SecaoDeProducao({
  producao,
  data,
}: {
  producao: PainelDeProducao
  data: ISODateString
}) {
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
        <List hasDividers density="compact">
          {producao.produtos.map((produto) => (
            <ListItem
              key={produto.produtoId}
              label={produto.nome}
              endContent={<Text weight="semibold">{quantidade.format(produto.quantidade)} un</Text>}
            />
          ))}
        </List>
      )}
    </SecaoDoPainel>
  )
}

/**
 * "O que comprar": insumos e embalagens inteiras da produção do dia; custo só para Dono e Gerente.
 * A geração da lista fica na ação rápida do Hoje, para não repetir o botão em duas seções.
 * #140: separa custo de produção vs reposição do mínimo.
 */
export function SecaoDeCompras({ producao }: { producao: PainelDeProducao }) {
  const restantes = producao.totalDeInsumos - producao.compras.length
  const temReposicao = producao.custoDaReposicaoCentavos && producao.custoDaReposicaoCentavos > 0
  const apoio = producao.custoEstimadoCentavos === undefined
    ? "Insumos para a produção do dia."
    : temReposicao
      ? `Produção: ${formatarReais(producao.custoDaProducaoCentavos ?? 0)} · Reposição do mínimo: ${formatarReais(producao.custoDaReposicaoCentavos ?? 0)}`
      : `Insumos para a produção do dia · custo estimado ${formatarReais(producao.custoEstimadoCentavos)}`
  return (
    <SecaoDoPainel titulo="Comprar" apoio={apoio}>
      {producao.compras.length === 0 ? (
        <EmptyState isCompact title="Nada para comprar" description="Sem necessidade de insumos para esta data." />
      ) : (
        <List hasDividers density="compact">
          {producao.compras.map((compra) => {
            const motivo = textoDoMotivo(compra.motivo)
            return (
              <ListItem
                key={compra.insumoId}
                label={compra.nome}
                description={[
                  `${compra.embalagens} ${compra.embalagens === 1 ? "embalagem" : "embalagens"}`,
                  descreverEmbalagens({
                    embalagens: compra.embalagens,
                    embalagem: { quantidade: compra.embalagemQuantidade },
                    unidade: compra.unidade,
                  }),
                  motivo,
                ].filter(Boolean).join(" · ")}
                endContent={
                  <Text weight="semibold">{formatarQuantidade(compra.quantidadeNecessaria, compra.unidade)}</Text>
                }
              />
            )
          })}
        </List>
      )}
      {restantes > 0 ? (
        <Text color="secondary">{`E mais ${restantes} ${restantes === 1 ? "insumo" : "insumos"} na lista completa.`}</Text>
      ) : null}
    </SecaoDoPainel>
  )
}
