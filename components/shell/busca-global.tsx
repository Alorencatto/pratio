"use client"

import { Button } from "@astryxdesign/core/Button"
import { CommandPalette } from "@astryxdesign/core/CommandPalette"
import { HStack } from "@astryxdesign/core/HStack"
import { Icon } from "@astryxdesign/core/Icon"
import { IconButton } from "@astryxdesign/core/IconButton"
import { Kbd } from "@astryxdesign/core/Kbd"
import { Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useHotkeys } from "@astryxdesign/core/hooks"
import type { SearchableItem, SearchSource } from "@astryxdesign/core/Typeahead"
import { useRouter } from "next/navigation"
import { useCallback, useMemo, useRef, useState } from "react"

import { formatarTelefoneBR } from "@/lib/domain/telefone"
import type { ResultadoBuscaGlobal } from "@/lib/domain/busca-global"
import { consultar } from "@/lib/http/cliente"

type ItemBusca = SearchableItem<{ group: string; href: string; descricao?: string }>

interface BuscaGlobalProps {
  celular: boolean
}

function itensDoResultado(resultado: ResultadoBuscaGlobal): ItemBusca[] {
  return [
    ...resultado.pedidos.map((pedido) => ({
      id: `pedido:${pedido.id}`,
      label: `#${pedido.numero} · ${pedido.clienteNome}`,
      auxiliaryData: {
        group: "Pedidos",
        href: `/pedidos/${pedido.id}`,
        descricao: pedido.clienteTelefone ? formatarTelefoneBR(pedido.clienteTelefone) : undefined,
      },
    })),
    ...resultado.clientes.map((cliente) => ({
      id: `cliente:${cliente.id}`,
      label: cliente.nome,
      auxiliaryData: {
        group: "Clientes",
        href: `/clientes/${cliente.id}`,
        descricao: formatarTelefoneBR(cliente.telefone),
      },
    })),
    ...resultado.produtos.map((produto) => ({
      id: `produto:${produto.id}`,
      label: produto.nome,
      auxiliaryData: { group: "Produtos", href: `/produtos/${produto.id}` },
    })),
  ]
}

export function BuscaGlobal({ celular }: BuscaGlobalProps) {
  const router = useRouter()
  const gatilhoRef = useRef<HTMLButtonElement>(null)
  const focoAnterior = useRef<HTMLElement | null>(null)
  const itensPorId = useRef(new Map<string, ItemBusca>())
  const [aberta, setAberta] = useState(false)
  const [falhou, setFalhou] = useState(false)
  const [termo, setTermo] = useState("")
  const [tentativa, setTentativa] = useState(0)

  const abrir = useCallback(() => {
    focoAnterior.current = document.activeElement instanceof HTMLElement ? document.activeElement : gatilhoRef.current
    setFalhou(false)
    setAberta(true)
  }, [])

  const fechar = useCallback(() => {
    setAberta(false)
    setFalhou(false)
    const destino = focoAnterior.current ?? gatilhoRef.current
    queueMicrotask(() => destino?.focus())
  }, [])

  useHotkeys([
    { keys: "mod+k", allowInInputs: true, onPress: () => (aberta ? fechar() : abrir()) },
  ])

  const searchSource = useMemo<SearchSource<ItemBusca>>(() => ({
    bootstrap: () => [],
    cancel: () => undefined,
    async search(query) {
      setTermo(query)
      try {
        const resultado = await consultar<ResultadoBuscaGlobal>(
          `/api/v1/busca?q=${encodeURIComponent(query)}&tentativa=${tentativa}`,
        )
        const itens = itensDoResultado(resultado)
        itensPorId.current = new Map(itens.map((item) => [item.id, item]))
        setFalhou(false)
        return itens
      } catch {
        setFalhou(true)
        return []
      }
    },
  }), [tentativa])

  function aoMudarAbertura(proxima: boolean) {
    if (proxima) abrir()
    else fechar()
  }

  function aoEscolher(valor: string) {
    const item = itensPorId.current.get(valor)
    if (!item) return
    fechar()
    router.push(item.auxiliaryData?.href ?? "/hoje")
  }

  const vazio = falhou ? (
    <VStack gap={2}>
      <Text>Não foi possível buscar agora.</Text>
      <Button label="Tentar de novo" variant="secondary" size="sm" onClick={() => setTentativa((n) => n + 1)} />
    </VStack>
  ) : (
    <Text>
      {termo
        ? `Nada encontrado para ${termo}. Revise o termo e tente de novo.`
        : "Nada encontrado. Revise o termo e tente de novo."}
    </Text>
  )

  return (
    <>
      {celular ? (
        <IconButton
          ref={gatilhoRef}
          label="Buscar pedido, cliente ou produto"
          icon={<Icon icon="search" />}
          variant="ghost"
          onClick={abrir}
        />
      ) : (
        <Button
          ref={gatilhoRef}
          label="Buscar pedido, cliente ou produto"
          variant="secondary"
          icon={<Icon icon="search" />}
          onClick={abrir}
        >
          <HStack gap={2} vAlign="center">
            <Text>Buscar pedido, cliente ou produto</Text>
            <Kbd keys="mod+k" />
          </HStack>
        </Button>
      )}
      <CommandPalette
        isOpen={aberta}
        onOpenChange={aoMudarAbertura}
        searchSource={searchSource}
        onValueChange={aoEscolher}
        label="Busca global"
        width={celular ? "100%" : 640}
        maxHeight={celular ? "100%" : 480}
        emptyBootstrapText="Digite para buscar pedido, cliente ou produto."
        emptySearchText={vazio}
        renderItem={(item) => (
          <VStack gap={0}>
            <Text>{item.label}</Text>
            {item.auxiliaryData?.descricao ? <Text color="secondary">{item.auxiliaryData.descricao}</Text> : null}
          </VStack>
        )}
      />
    </>
  )
}
