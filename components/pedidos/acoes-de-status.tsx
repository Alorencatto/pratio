"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"

import { ResumoFixo } from "@/components/comuns/resumo-fixo"
import { ACAO_PARA_STATUS } from "@/lib/domain/rotulos"
import type { StatusPedido } from "@/lib/generated/prisma/enums"
import { postar } from "@/lib/http/cliente"

interface AcoesDeStatusProps {
  pedidoId: string
  statusAtual: string
  totalFormatado: string
  proximos: StatusPedido[]
  carregando: boolean
  executar: (fn: () => Promise<unknown>) => Promise<void>
}

/** Barra fixa com a próxima etapa principal do pedido (RF-403, Onda 1). */
export function AcoesDeStatus({
  pedidoId,
  statusAtual,
  totalFormatado,
  proximos,
  carregando,
  executar,
}: AcoesDeStatusProps) {
  const avancos = proximos.filter(
    (status): status is Exclude<StatusPedido, "PENDENTE" | "CANCELADO"> =>
      status !== "PENDENTE" && status !== "CANCELADO",
  )

  if (!avancos.length) return null

  return (
    <ResumoFixo
      titulo="Próxima etapa"
      itens={[
        { rotulo: "Status", valor: statusAtual },
        { rotulo: "Total", valor: totalFormatado },
      ]}
      acao={
        <HStack gap={2} wrap="wrap">
          {avancos.map((status, indice) => (
            <Button
              key={status}
              label={ACAO_PARA_STATUS[status]}
              variant={indice === 0 ? "primary" : "secondary"}
              size="lg"
              isLoading={carregando}
              onClick={() => executar(() => postar(`/api/v1/pedidos/${pedidoId}/status`, { para: status }))}
            />
          ))}
        </HStack>
      }
    />
  )
}
