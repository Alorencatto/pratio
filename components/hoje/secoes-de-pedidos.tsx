import type { PedidoDoDia } from "@/lib/services/hoje"

import { LinhaDoTempoDeEntregas } from "./linha-do-tempo-de-entregas"

/** Entregas e retiradas do dia em linha do tempo (#149); atalho para /entregas. */
export function SecaoDeEntregas({ pedidos, titulo }: { pedidos: PedidoDoDia[]; titulo: string }) {
  return <LinhaDoTempoDeEntregas pedidos={pedidos} titulo={titulo} />
}
