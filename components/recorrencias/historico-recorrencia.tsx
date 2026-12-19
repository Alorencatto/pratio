"use client"

import { Link } from "@astryxdesign/core/Link"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

export type EventoRecorrencia = {
  id: string
  acao: string
  data?: string
  pedidoId?: string
  motivo?: string
  omitidos?: string[]
}

export const rotuloOcorrencia: Record<string, string> = {
  GERADO: "Pedido gerado",
  NAO_GERADO: "Não gerado",
  PULAR: "Ocorrência pulada",
  PRAZO_EXPIRADO: "Prazo expirado",
  BLOQUEADO: "Geração bloqueada",
}

export function HistoricoRecorrencia({ eventos }: { eventos: EventoRecorrencia[] }) {
  if (!eventos.length) return <Text color="secondary">Nenhum resultado ainda.</Text>
  return (
    <VStack gap={2}>
      {eventos.map(h => (
        <VStack key={h.id} gap={1}>
          <Text>{h.data?.split("-").reverse().join("/")} · {rotuloOcorrencia[h.acao] ?? h.acao}{h.motivo ? " · " + h.motivo : ""}</Text>
          {!!h.omitidos?.length && <Text>Produtos indisponíveis: {h.omitidos.join(", ")}</Text>}
          {h.pedidoId && <Link href={"/pedidos/" + h.pedidoId}>Abrir pedido</Link>}
        </VStack>
      ))}
    </VStack>
  )
}
