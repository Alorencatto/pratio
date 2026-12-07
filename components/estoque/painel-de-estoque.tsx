"use client"

import type { listarLotesDeEstoque } from "@/lib/services/consulta-de-lotes"
import { LotesDeEstoque } from "./lotes-de-estoque"
import { useState, type ComponentProps } from "react"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import type { PaginaComCursor } from "@/components/comuns/use-paginacao-por-cursor"
import { ComprasRegistradas } from "./compras-registradas"
import { GerenciarItemDeEstoque } from "./gerenciar-item-de-estoque"
import { ImportacaoDeNota } from "./importacao-de-nota"
import { ListaDeSaldos, type TipoEstoqueLista } from "./lista-de-saldos"
import type { ItemDeEstoque } from "./seletor-de-item-de-estoque"

type Compras = Omit<ComponentProps<typeof ComprasRegistradas>, "aoRegistrar" | "revisao" | "compraId" | "aoMudarCompra" | "aoImportarNota">
type Vista = "lista" | "item" | "compras" | "nota"

function lerTipo(valor: string | null): TipoEstoqueLista {
  return valor === "PRODUTOS" ? "PRODUTOS" : "INSUMOS"
}

/** Painel de estoque: lista de saldos, gestão do item, compras e importação da nota. */
export function PainelDeEstoque({
  inicialInsumos,
  inicialProdutos,
  itemInicial,
  lotes = [],
  podeImprimirLotes,
  compras,
}: {
  inicialInsumos: PaginaComCursor<ItemDeEstoque>
  inicialProdutos: PaginaComCursor<ItemDeEstoque>
  itemInicial?: ItemDeEstoque | null
  lotes?: Awaited<ReturnType<typeof listarLotesDeEstoque>>
  podeImprimirLotes?: boolean
  compras?: Compras
}) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const tipo = lerTipo(searchParams.get("tipo"))
  const itemId = searchParams.get("item")
  const vistaParam = searchParams.get("vista")
  const [revisaoCompras, setRevisaoCompras] = useState(0)
  const [revisaoLista, setRevisaoLista] = useState(0)
  const [itemEmEdicao, setItemEmEdicao] = useState<ItemDeEstoque | null>(null)

  const itemAtivo = itemEmEdicao
    ?? (itemInicial && itemId && itemInicial.id === itemId ? itemInicial : null)

  const vista: Vista = vistaParam === "compras" && compras
    ? "compras"
    : vistaParam === "nota" && compras
      ? "nota"
      : itemId
        ? "item"
        : "lista"

  function navegar(valores: Record<string, string | null>) {
    const parametros = new URLSearchParams(searchParams.toString())
    for (const [chave, valor] of Object.entries(valores)) {
      if (valor) parametros.set(chave, valor)
      else parametros.delete(chave)
    }
    const query = parametros.size ? `?${parametros}` : ""
    router.push(`${pathname}${query}`)
  }

  function aoMudarTipo(novo: TipoEstoqueLista) {
    setItemEmEdicao(null)
    navegar({
      tipo: novo === "INSUMOS" ? null : novo,
      item: null,
      vista: null,
    })
  }

  function aoGerenciar(item: ItemDeEstoque) {
    setItemEmEdicao(item)
    navegar({ item: item.id, vista: null })
  }

  function aoVoltarLista() {
    setItemEmEdicao(null)
    navegar({ item: null, vista: null, compra: null, origem: null, rascunho: null })
    setRevisaoLista((n) => n + 1)
  }

  const acoesCabecalho = compras ? (
    <HStack gap={2} hAlign="end" wrap="wrap">
      {vista === "lista" ? (
        <>
          <Button
            label="Compras registradas"
            variant="secondary"
            onClick={() => navegar({ vista: "compras", item: null })}
          />
          <Button
            label="Importar foto da nota"
            variant="primary"
            onClick={() => navegar({ vista: "nota", item: null })}
          />
        </>
      ) : vista !== "item" ? (
        <Button label="Voltar ao estoque" variant="secondary" onClick={aoVoltarLista} />
      ) : null}
    </HStack>
  ) : null

  return (
    <Layout
      contentWidth={1120}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} vAlign="center" hAlign="between" wrap="wrap">
            <VStack gap={1}>
              <Heading level={1}>{vista === "compras" ? "Compras" : vista === "nota" ? "Importar nota de compra" : "Estoque"}</Heading>
              {vista === "lista" || vista === "item" ? (
                <Text type="supporting">
                  Saldos e movimentações. Cadastre itens em{" "}
                  <Link href="/insumos" type="supporting">Insumos</Link>
                  {" "}e{" "}
                  <Link href="/produtos" type="supporting">Produtos</Link>.
                </Text>
              ) : null}
            </VStack>
            {acoesCabecalho}
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {vista === "lista" ? (
              <ListaDeSaldos
                key={`${tipo}-${revisaoLista}`}
                tipo={tipo}
                inicial={tipo === "PRODUTOS" ? inicialProdutos : inicialInsumos}
                aoGerenciar={aoGerenciar}
                aoMudarTipo={aoMudarTipo}
              />
            ) : null}
            {vista === "item" && itemAtivo ? (
              <GerenciarItemDeEstoque
                key={`${itemAtivo.id}-${revisaoLista}`}
                tipo={tipo}
                itemInicial={itemAtivo}
                aoVoltar={aoVoltarLista}
              />
            ) : null}
            {vista === "lista" || (vista === "item" && itemInicial?.id === itemId) ? (
              <LotesDeEstoque key={itemId ?? "alertas"} lotes={lotes} doItem={vista === "item"} podeRegistrarPerda
                podeImprimir={podeImprimirLotes} aoRegistrarPerda={() => {
                  setItemEmEdicao(null)
                  setRevisaoLista((n) => n + 1)
                }} />
            ) : null}
            {vista === "compras" && compras ? (
              <ComprasRegistradas
                {...compras}
                revisao={revisaoCompras}
                compraId={searchParams.get("compra") ?? undefined}
                aoMudarCompra={(compra) => navegar({ compra })}
                aoImportarNota={() => navegar({ vista: "nota", compra: null, origem: "compras" })}
                aoRegistrar={async () => {
                  router.refresh()
                  setRevisaoCompras((n) => n + 1)
                  setRevisaoLista((n) => n + 1)
                }}
              />
            ) : null}
            {vista === "nota" && compras ? (
              <ImportacaoDeNota
                hoje={compras.hoje}
                fornecedores={compras.fornecedores}
                insumos={compras.insumos}
                rascunhoId={searchParams.get("rascunho") ?? undefined}
                aoConcluir={(compra) => {
                  setRevisaoCompras((n) => n + 1)
                  setRevisaoLista((n) => n + 1)
                  navegar({ vista: "compras", item: null, compra, origem: null, rascunho: null })
                }}
                aoCancelar={() => searchParams.get("origem") === "compras"
                  ? navegar({ vista: "compras", compra: null, origem: null, rascunho: null })
                  : aoVoltarLista()}
              />
            ) : null}
          </VStack>
        </LayoutContent>
      }
    />
  )
}
