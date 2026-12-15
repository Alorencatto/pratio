import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { List, ListItem } from "@astryxdesign/core/List"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { dataAmigavel, formatarPercentual, formatarReais } from "@/lib/domain/rotulos"
import type { ISODateString } from "@/lib/domain/datas"
import { totalPrecisaDeVoce } from "@/lib/domain/hoje-resumo"
import type { DadosDoAlertaDeInflacao, PedidoQueExigeAcao } from "@/lib/services/hoje"
import type { PendenciaNutricional } from "@/lib/services/pendencias-nutricionais"

type LoteAlerta = {
  id: string
  nome: string
  codigo: string
  validade: string | null
  alerta: string | null
  insumoId: string | null
  produtoId: string | null
}

type AlertaInflacao = { id: string; criadoEm: string; dados: DadosDoAlertaDeInflacao }

function verboDoPedido(motivo: string): string {
  if (motivo === "Aguardando confirmação") return "Confirmar"
  if (motivo === "Entrega atrasada") return "Resolver"
  if (motivo === "Entregue sem pagamento completo") return "Receber"
  return "Abrir"
}

function badgeDoPedido(motivo: string): { label: string; variant: "warning" | "error" | "info" } {
  if (motivo === "Aguardando confirmação") return { label: "Confirmar", variant: "warning" }
  if (motivo === "Entrega atrasada") return { label: "Atrasado", variant: "error" }
  return { label: "Pagamento", variant: "info" }
}

/**
 * Caixa única de urgências do Hoje (RF-501 / RF-807).
 * Nesta fatia os botões só navegam; não mudam estado.
 */
type DivergenciaEstoque = {
  id: string
  insumoId: string
  nome: string
  unidade: string
  quantidade: string
}

export function PrecisaDeVoce({
  pedidos,
  nutricao,
  alertasInflacao,
  lotes,
  divergenciasEstoque,
  hoje,
}: {
  pedidos: PedidoQueExigeAcao[]
  nutricao?: PendenciaNutricional[] | null
  alertasInflacao?: AlertaInflacao[]
  lotes: LoteAlerta[]
  divergenciasEstoque?: DivergenciaEstoque[]
  hoje: ISODateString
}) {
  const pendencias = nutricao ?? []
  const alertas = alertasInflacao ?? []
  const divergencias = divergenciasEstoque ?? []
  const lotesComAlerta = lotes.filter((lote) => lote.alerta === "vencidos" || lote.alerta === "vencendo")
  const totalInflacao = alertas.reduce(
    (soma, alerta) => soma + alerta.dados.insumos.length + alerta.dados.produtos.length,
    0,
  )
  const total = totalPrecisaDeVoce({
    pedidos: pedidos.length,
    nutricao: pendencias.length,
    inflacao: totalInflacao,
    validade: lotesComAlerta.length,
    divergencias: divergencias.length,
  })

  return (
    <Card padding={4} className="pratio-hoje-precisa">
      <VStack gap={3}>
        <Heading level={2}>{total > 0 ? `Precisa de você (${total})` : "Precisa de você"}</Heading>
        {total === 0 ? (
          <EmptyState
            isCompact
            title="Tudo certo por aqui"
            description="Nenhum pedido esperando você."
          />
        ) : (
          <List hasDividers density="compact">
            {pedidos.map((pedido) => {
              const badge = badgeDoPedido(pedido.motivo)
              return (
                <ListItem
                  key={`${pedido.id}-${pedido.motivo}`}
                  label={`Pedido #${pedido.numero} · ${pedido.cliente}`}
                  description={`${pedido.motivo} · entrega ${dataAmigavel(pedido.dataEntrega, hoje).toLocaleLowerCase("pt-BR")}`}
                  startContent={<Badge label={badge.label} variant={badge.variant} />}
                  endContent={
                    <Button
                      label={verboDoPedido(pedido.motivo)}
                      href={`/pedidos/${pedido.id}`}
                      variant="secondary"
                      size="sm"
                    />
                  }
                />
              )
            })}
            {pendencias.map((item) => {
              const estado = item.estado === "DESATUALIZADO" ? "Desatualizado" : "Incompleto"
              const apoio = [
                estado,
                item.naSemana ? "no cardápio da semana" : null,
                item.insumoNome ? `falta em ${item.insumoNome}` : null,
              ]
                .filter(Boolean)
                .join(" · ")
              return (
                <ListItem
                  key={item.produtoId}
                  label={item.nome}
                  description={apoio}
                  startContent={
                    <Badge
                      label={estado}
                      variant={item.estado === "DESATUALIZADO" ? "warning" : "error"}
                    />
                  }
                  endContent={
                    <Button
                      label={item.estado === "DESATUALIZADO" ? "Atualizar" : "Completar"}
                      href={`/produtos/${item.produtoId}`}
                      variant="secondary"
                      size="sm"
                    />
                  }
                />
              )
            })}
            {alertas.flatMap((alerta) => [
              ...alerta.dados.insumos.map((insumo) => (
                <ListItem
                  key={`${alerta.id}-insumo-${insumo.insumoId}`}
                  label={insumo.nome}
                  description={`Custo subiu ${formatarPercentual(insumo.percentual, 2)}`}
                  startContent={<Badge label="Inflação" variant="warning" />}
                  endContent={
                    <Button
                      label="Abrir insumo"
                      href={`/insumos/${insumo.insumoId}`}
                      variant="secondary"
                      size="sm"
                    />
                  }
                />
              )),
              ...alerta.dados.produtos.map((produto) => (
                <ListItem
                  key={`${alerta.id}-produto-${produto.id}`}
                  label={produto.nome}
                  description={`Lucro ${formatarReais(produto.lucroAntesCentavos)} → ${formatarReais(produto.lucroDepoisCentavos)}`}
                  startContent={<Badge label="Preço" variant="warning" />}
                  endContent={
                    <Button
                      label="Abrir ficha"
                      href={`/produtos/${produto.id}`}
                      variant="secondary"
                      size="sm"
                    />
                  }
                />
              )),
            ])}
            {lotesComAlerta.map((lote) => {
              const validade = lote.validade?.split("-").reverse().join("/")
              const destino = lote.produtoId
                ? `/estoque?tipo=PRODUTOS&item=${lote.produtoId}`
                : lote.insumoId
                  ? `/estoque?tipo=INSUMOS&item=${lote.insumoId}`
                  : "/estoque"
              return (
                <ListItem
                  key={lote.id}
                  label={lote.nome}
                  description={[
                    lote.codigo,
                    validade ? `Validade ${validade}` : null,
                    lote.alerta === "vencidos" ? "Vencido" : "Vence em até 7 dias",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  startContent={
                    <Badge
                      label={lote.alerta === "vencidos" ? "Vencido" : "Validade"}
                      variant={lote.alerta === "vencidos" ? "error" : "warning"}
                    />
                  }
                  endContent={<Button label="Ver lote" href={destino} variant="secondary" size="sm" />}
                />
              )
            })}
            {divergencias.map((item) => (
              <ListItem
                key={item.id}
                label={item.nome}
                description={`Saldo não registrado · ${item.quantidade} ${item.unidade.toLowerCase()}`}
                startContent={<Badge label="Divergência" variant="warning" />}
                endContent={
                  <Button
                    label="Conferir"
                    href={`/estoque?tipo=INSUMOS&item=${item.insumoId}`}
                    variant="secondary"
                    size="sm"
                  />
                }
              />
            ))}
          </List>
        )}
        {total === 0 ? <Text color="secondary">Quando algo precisar de ação, aparece aqui.</Text> : null}
      </VStack>
    </Card>
  )
}
