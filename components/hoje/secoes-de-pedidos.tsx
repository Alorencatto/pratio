import { Badge } from "@astryxdesign/core/Badge"
import { Button } from "@astryxdesign/core/Button"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { List, ListItem } from "@astryxdesign/core/List"

import { corDoStatus, ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import type { PedidoDoDia } from "@/lib/services/hoje"

import { SecaoDoPainel } from "./secao-do-painel"

function varianteDoBadge(status: PedidoDoDia["status"]): "warning" | "success" | "error" | "info" | "neutral" {
  const cor = corDoStatus(status)
  if (cor === "warning") return "warning"
  if (cor === "success") return "success"
  if (cor === "error") return "error"
  if (cor === "accent") return "info"
  return "neutral"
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
              label={`#${pedido.numero} · ${pedido.cliente}`}
              description={[pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada", pedido.janela].filter(Boolean).join(" · ")}
              endContent={
                <Badge
                  label={ROTULO_STATUS_PEDIDO[pedido.status]}
                  variant={varianteDoBadge(pedido.status)}
                />
              }
            />
          ))}
        </List>
      )}
    </SecaoDoPainel>
  )
}
