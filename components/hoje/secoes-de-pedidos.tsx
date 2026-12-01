import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { List, ListItem } from "@astryxdesign/core/List"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Text } from "@astryxdesign/core/Text"

import { corDoStatus, dataAmigavel, ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import type { ISODateString } from "@/lib/domain/datas"
import type { PedidoDoDia, PedidoQueExigeAcao } from "@/lib/services/hoje"

import { SecaoDoPainel } from "./secao-do-painel"

/** Pedidos que pedem uma decisão: confirmar, atrasados e entregues sem pagamento completo. */
export function SecaoDeAcoes({ pedidos, hoje }: { pedidos: PedidoQueExigeAcao[]; hoje: ISODateString }) {
  return (
    <SecaoDoPainel titulo="Exigem ação" apoio="Pedidos que dependem de você para seguir.">
      {pedidos.length === 0 ? (
        <EmptyState isCompact title="Tudo em dia" description="Nenhum pedido precisa de ação agora." />
      ) : (
        <List hasDividers density="compact">
          {pedidos.map((pedido) => (
            <ListItem
              key={`${pedido.id}-${pedido.motivo}`}
              href={`/pedidos/${pedido.id}`}
              label={`Pedido #${pedido.numero} · ${pedido.cliente}`}
              description={`${pedido.motivo} · entrega ${dataAmigavel(pedido.dataEntrega, hoje).toLocaleLowerCase("pt-BR")}`}
            />
          ))}
        </List>
      )}
    </SecaoDoPainel>
  )
}

/** Entregas e retiradas do dia, ordenadas pela janela combinada. */
export function SecaoDeEntregas({ pedidos, titulo }: { pedidos: PedidoDoDia[]; titulo: string }) {
  return (
    <SecaoDoPainel
      titulo={titulo}
      acao={<Button label="Agenda de entregas" variant="secondary" size="sm" href="/entregas" />}
    >
      {pedidos.length === 0 ? (
        <EmptyState isCompact title="Nenhuma entrega ou retirada" description="Nada combinado para esta data." />
      ) : (
        <List hasDividers density="compact">
          {pedidos.map((pedido) => (
            <ListItem
              key={pedido.id}
              href={`/pedidos/${pedido.id}`}
              startContent={<StatusDot variant={corDoStatus(pedido.status)} label={ROTULO_STATUS_PEDIDO[pedido.status]} />}
              label={`#${pedido.numero} · ${pedido.cliente}`}
              description={[pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada", pedido.janela].filter(Boolean).join(" · ")}
              endContent={<Text color="secondary">{ROTULO_STATUS_PEDIDO[pedido.status]}</Text>}
            />
          ))}
        </List>
      )}
    </SecaoDoPainel>
  )
}
