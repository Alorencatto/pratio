"use client"

import { EmptyState } from "@astryxdesign/core/EmptyState"
import { Tab, TabList } from "@astryxdesign/core/TabList"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import type { ISODateString } from "@/lib/domain/datas"
import { ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"

import { CartaoDoPedido } from "./cartao-do-pedido"
import { DialogoMotivoCancelamento } from "./dialogo-motivo-cancelamento"
import { STATUS_DO_PEDIDO, type PedidoLinha } from "./pedido-linha"
import { useMovimentoDoPedido } from "./use-movimento-do-pedido"

interface KanbanEmAbasProps {
  pedidos: PedidoLinha[]
  papel: PapelMembro
  hoje: ISODateString
  onAtualizar: () => void | Promise<void>
}

/** No celular, uma etapa por vez, com o mesmo card e a mesma gravação do quadro (RF-402, RF-403). */
export function KanbanEmAbas({ pedidos, papel, hoje, onAtualizar }: KanbanEmAbasProps) {
  const movimento = useMovimentoDoPedido(papel, onAtualizar)
  const [aba, setAba] = useState<string>(
    STATUS_DO_PEDIDO.find((coluna) => pedidos.some((pedido) => pedido.status === coluna.value))?.value ?? "PENDENTE",
  )
  const daAba = pedidos.filter((pedido) => movimento.statusDe(pedido) === aba)
  const rotulo = ROTULO_STATUS_PEDIDO[aba as StatusPedido] ?? aba

  return (
    <VStack gap={3}>
      <TabList role="tablist" value={aba} onChange={setAba} overflow="scroll">
        {STATUS_DO_PEDIDO.map((coluna) => (
          <Tab
            key={coluna.value}
            value={coluna.value}
            label={coluna.label}
            endContent={<Text type="supporting">{pedidos.filter((pedido) => movimento.statusDe(pedido) === coluna.value).length}</Text>}
          />
        ))}
      </TabList>
      {daAba.length === 0 ? (
        <EmptyState title={`Nenhum pedido ${rotulo.toLocaleLowerCase("pt-BR")}`} description="Os pedidos aparecem aqui quando mudam de etapa." />
      ) : (
        <VStack gap={3}>
          {daAba.map((pedido) => (
            <CartaoDoPedido
              key={pedido.id}
              pedido={pedido}
              status={movimento.statusDe(pedido)}
              papel={papel}
              hoje={hoje}
              onMover={(para) => void movimento.mover(pedido, para)}
            />
          ))}
        </VStack>
      )}
      <DialogoMotivoCancelamento
        pedido={movimento.cancelando}
        motivo={movimento.motivo}
        erro={movimento.erro}
        processando={movimento.processando}
        onMotivo={movimento.setMotivo}
        onFechar={movimento.fecharCancelamento}
        onConfirmar={() => void movimento.confirmarCancelamento()}
      />
    </VStack>
  )
}
