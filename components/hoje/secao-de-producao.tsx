import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { List, ListItem } from "@astryxdesign/core/List"
import { Text } from "@astryxdesign/core/Text"

import { descreverEmbalagens, formatarQuantidade } from "@/lib/domain/lista-compras-texto"
import { formatarReais } from "@/lib/domain/rotulos"
import type { ISODateString } from "@/lib/domain/datas"
import type { PainelDeProducao } from "@/lib/services/hoje"

import { SecaoDoPainel } from "./secao-do-painel"

const quantidade = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 })

/** "O que produzir": necessidade planejada pelos pedidos do dia, não quantidade produzida (RF-502). */
export function SecaoDeProducao({ producao, data }: { producao: PainelDeProducao; data: ISODateString }) {
  return (
    <SecaoDoPainel
      titulo="Produzir"
      apoio="Necessidade planejada pelos pedidos confirmados, em produção ou prontos."
      acao={<Button label="Ver produção" href={`/producao?de=${data}`} variant="secondary" size="md" />}
    >
      {producao.produtos.length === 0 ? (
        <EmptyState isCompact title="Nada para produzir" description="Nenhum pedido confirmado para esta data." />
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
 */
export function SecaoDeCompras({ producao }: { producao: PainelDeProducao }) {
  const restantes = producao.totalDeInsumos - producao.compras.length
  return (
    <SecaoDoPainel
      titulo="Comprar"
      apoio={
        producao.custoEstimadoCentavos === undefined
          ? "Insumos para a produção do dia."
          : `Insumos para a produção do dia · custo estimado ${formatarReais(producao.custoEstimadoCentavos)}`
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
                description={`${compra.embalagens} ${compra.embalagens === 1 ? "embalagem" : "embalagens"} · ${descreverEmbalagens({
                embalagens: compra.embalagens,
                embalagem: { quantidade: compra.embalagemQuantidade },
                unidade: compra.unidade,
                })}`}
              endContent={<Text weight="semibold">{formatarQuantidade(compra.quantidadeNecessaria, compra.unidade)}</Text>}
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
