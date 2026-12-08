"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import { Heading, Text } from "@astryxdesign/core/Text"
import { useState } from "react"

import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { formatarReais } from "@/lib/domain/rotulos"

import type { ItemDoPedido, ProdutoDoPedido } from "./totais-do-pedido"

interface Props {
  produtos: ProdutoDoPedido[]
  itens: ItemDoPedido[]
  onChange: (itens: ItemDoPedido[]) => void
  erros: ErroDeCampo[]
}

/** Passo 2 do pedido: produtos e quantidades. A lista de itens rola na própria região. */
export function ItensDoPedido({ produtos, itens, onChange, erros }: Props) {
  const ativos = produtos.filter((p) => p.ativo)
  // Com um único produto ativo, ele já vem escolhido: um clique em Adicionar basta.
  const unico = ativos.length === 1 ? ativos[0]!.id : ""
  const [produtoId, setProdutoId] = useState(unico)
  const [quantidade, setQuantidade] = useState<number | null>(1)
  const [aviso, setAviso] = useState("")
  const [avisoQuantidade, setAvisoQuantidade] = useState("")

  function adicionar() {
    setAviso("")
    setAvisoQuantidade("")
    const escolhido = produtoId
    if (!escolhido) return setAviso("Escolha um produto para adicionar.")
    const q = quantidade ?? 0
    if (!Number.isInteger(q) || q < 1 || q > 999) {
      return setAvisoQuantidade("Informe uma quantidade inteira de 1 a 999.")
    }
    const existente = itens.find((i) => i.produtoId === escolhido)
    onChange(
      existente
        ? itens.map((i) => (i.produtoId === escolhido ? { ...i, quantidade: Math.min(999, i.quantidade + q) } : i))
        : [...itens, { produtoId: escolhido, quantidade: q }],
    )
    setProdutoId(unico)
    setQuantidade(1)
    setAviso("")
    setAvisoQuantidade("")
  }

  function ajustar(id: string, q: number) {
    onChange(itens.map((i) => (i.produtoId === id ? { ...i, quantidade: q } : i)))
  }

  function remover(id: string) {
    onChange(itens.filter((i) => i.produtoId !== id))
  }

  return (
    <>
      <Heading level={2}>2. Produtos</Heading>
      <section className="pratio-linha-de-campos pratio-linha-de-campos--adicionar" id={idDoCampo("itens")}>
        <AutocompleteDeReferencia
          label="Produto"
          emptySearchText="Nenhum produto com esse nome."
          value={produtoId}
          onChange={(v) => setProdutoId(v ?? "")}
          options={ativos.map((p) => ({ value: p.id, label: `${p.nome} · ${formatarReais(p.precoVendaCentavos)}` }))}
          status={aviso ? { type: "error", message: aviso } : statusDoCampo(erros, "itens")}
        />
        <NumberInput
          label="Quantidade"
          isIntegerOnly
          value={quantidade}
          onChange={(v) => {
            setQuantidade(v)
            setAvisoQuantidade(v !== null && (!Number.isInteger(v) || v < 1 || v > 999) ? "Informe uma quantidade inteira de 1 a 999." : "")
          }}
          onEnter={adicionar}
          status={avisoQuantidade ? { type: "error", message: avisoQuantidade } : undefined}
        />
        <Text size="sm" color="secondary">
          {produtoId ? `${formatarReais(ativos.find((p) => p.id === produtoId)?.precoVendaCentavos ?? 0)} cada` : ""}
        </Text>
        <Button label="Adicionar" variant="secondary" onClick={adicionar} />
      </section>
      {itens.length ? (
        <ul className="pratio-lista-de-itens pratio-lista-rolavel" aria-label={`Produtos do pedido (${itens.length})`}>
          <li className="pratio-linha-item pratio-linha-item--cabecalho" aria-hidden="true">
            <Text size="sm" color="secondary">Produto ({itens.length})</Text>
            <Text size="sm" color="secondary">Quantidade</Text>
            <Text size="sm" color="secondary">Subtotal</Text>
            <Text size="sm" color="secondary">Ação</Text>
          </li>
          {itens.map((item, indice) => {
            const p = produtos.find((x) => x.id === item.produtoId)
            const nome = p?.nome ?? "Produto"
            return (
              <li key={item.produtoId} className="pratio-linha-item" id={idDoCampo(`itens.${indice}`)}>
                <Text>{nome} · {formatarReais(p?.precoVendaCentavos ?? 0)} cada</Text>
                <NumberInput
                  id={idDoCampo(`itens.${indice}.quantidade`)}
                  label={`Quantidade de ${nome}`}
                  isLabelHidden
                  isIntegerOnly
                  value={item.quantidade}
                  onChange={(v) => ajustar(item.produtoId, v ?? 0)}
                  status={
                    statusDoCampo(erros, `itens.${indice}.quantidade`) ??
                    (!Number.isInteger(item.quantidade) || item.quantidade < 1 || item.quantidade > 999
                      ? { type: "error", message: "Informe uma quantidade inteira de 1 a 999." }
                      : undefined)
                  }
                />
                <Text weight="semibold">{formatarReais((p?.precoVendaCentavos ?? 0) * Math.max(0, item.quantidade))}</Text>
                <Button label={`Remover ${nome}`} variant="ghost" onClick={() => remover(item.produtoId)}>Remover</Button>
              </li>
            )
          })}
        </ul>
      ) : (
        <Text color="secondary">Nenhum produto ainda. O total aparece no resumo ao adicionar o primeiro.</Text>
      )}
    </>
  )
}
