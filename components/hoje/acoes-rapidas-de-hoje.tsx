"use client"

import { Button } from "@astryxdesign/core/Button"
import { DropdownMenu } from "@astryxdesign/core/DropdownMenu"
import { HStack } from "@astryxdesign/core/HStack"

import type { ISODateString } from "@/lib/domain/datas"
import type { PapelMembro } from "@/lib/generated/prisma/enums"
import { AcaoGerarLista } from "@/components/producao/acao-gerar-lista"

const PAPEIS_QUE_CRIAM_PEDIDO: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE"]

/**
 * Barra de ações do Hoje: um primário, no máximo dois secundários e o resto em "Mais".
 * "Ver produção" aparece uma vez.
 */
export function AcoesRapidasDeHoje({
  papel,
  data,
  temProducao,
  temProdutosParaComprar,
  temFinanceiro,
  temNutricao,
}: {
  papel: PapelMembro
  data: ISODateString
  temProducao: boolean
  temProdutosParaComprar: boolean
  temFinanceiro: boolean
  temNutricao: boolean
}) {
  const mais = [
    temFinanceiro ? { label: "Cardápios", href: "/cardapios" } : null,
    temNutricao
      ? { label: "Ficha da semana", href: "/api/v1/nutricao/ficha-semana-pdf" }
      : null,
  ].filter((item): item is { label: string; href: string } => item !== null)

  return (
    <HStack gap={2} wrap="wrap" vAlign="center">
      {PAPEIS_QUE_CRIAM_PEDIDO.includes(papel) ? (
        <Button label="Novo pedido" href="/pedidos/novo" variant="primary" size="lg" />
      ) : null}
      {temProducao ? (
        <Button label="Ver produção" href={`/producao?de=${data}`} variant="secondary" size="lg" />
      ) : null}
      {temProducao ? (
        <AcaoGerarLista
          periodo={{ de: data, ate: data, incluirPendentes: false }}
          desabilitado={!temProdutosParaComprar}
          variant="secondary"
        />
      ) : null}
      {mais.length > 0 ? (
        <DropdownMenu
          button={{ label: "Mais", variant: "ghost", size: "lg" }}
          items={mais}
          presentation="adaptive"
        />
      ) : null}
    </HStack>
  )
}
