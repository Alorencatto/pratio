"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import { Switch } from "@astryxdesign/core/Switch"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useState } from "react"

import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { formatarQuantidade, removerItem, unidadesCompativeis, type Unidade } from "@/components/produtos/composicao"
import { converterMedidaCaseira } from "@/lib/domain/insumos-avancados"

import type { ItemDaReceita } from "./custo-da-receita"

export interface InsumoDaReceita {
  id: string
  nome: string
  tipo: string
  unidadeBase: "G" | "ML" | "UN"
  xicaraNaBase?: number | null
  colherNaBase?: number | null
}
export interface SubReceitaDaLista {
  id: string
  nome: string
  rendimentoUnidade: Unidade
}

type UnidadeDigitada = Unidade | "XICARA" | "COLHER"

interface Props {
  insumos: InsumoDaReceita[]
  subReceitas: SubReceitaDaLista[]
  itens: ItemDaReceita[]
  onChange: (itens: ItemDaReceita[]) => void
  erros: ErroDeCampo[]
}

/** Passo 2: itens da receita, com medida caseira, quantidade bruta e ordem; a lista rola na própria região. */
export function ItensDaReceita({ insumos, subReceitas, itens, onChange, erros }: Props) {
  const [novoId, setNovoId] = useState("")
  const [quantidade, setQuantidade] = useState<number | null>(null)
  const [unidade, setUnidade] = useState<UnidadeDigitada>("G")
  const [bruta, setBruta] = useState(true)
  const [aviso, setAviso] = useState("")
  const [avisoQuantidade, setAvisoQuantidade] = useState("")

  const sub = subReceitas.find((r) => `receita:${r.id}` === novoId)
  const insumo = insumos.find((i) => i.id === novoId)
  const base: Unidade | undefined = insumo?.unidadeBase ?? sub?.rendimentoUnidade
  const opcoesDeUnidade = [
    ...(base ? unidadesCompativeis(base) : (["G", "KG", "ML", "L", "UN"] as Unidade[])).map((v) => ({ value: v, label: v })),
    ...(insumo?.xicaraNaBase ? [{ value: "XICARA", label: "Xícara" }] : []),
    ...(insumo?.colherNaBase ? [{ value: "COLHER", label: "Colher" }] : []),
  ]
  const nomeDe = (item: ItemDaReceita) =>
    insumos.find((i) => i.id === item.insumoId)?.nome ?? subReceitas.find((r) => r.id === item.subReceitaId)?.nome ?? "Sub-receita"

  function adicionar() {
    setAviso("")
    setAvisoQuantidade("")
    if (!insumo && !sub) return setAviso("Escolha um insumo ou sub-receita para adicionar.")
    const caseira = unidade === "XICARA" || unidade === "COLHER"
    const fator = unidade === "XICARA" ? insumo?.xicaraNaBase : insumo?.colherNaBase
    if (caseira && !fator) return setAviso("Este insumo não tem essa medida caseira cadastrada.")
    const q = quantidade ?? 0
    if (!(q > 0)) return setAvisoQuantidade("Informe uma quantidade maior que zero.")
    const quantidadeFinal = caseira ? converterMedidaCaseira(q, fator!) : q
    if (!(quantidadeFinal > 0)) return setAvisoQuantidade("Informe uma quantidade maior que zero.")
    onChange([
      ...itens,
      {
        insumoId: sub ? null : novoId,
        subReceitaId: sub?.id ?? null,
        quantidade: quantidadeFinal,
        unidade: caseira ? insumo!.unidadeBase : (unidade as Unidade),
        quantidadeEhBruta: !sub && bruta,
        ordem: itens.length,
      },
    ])
    setNovoId("")
    setQuantidade(null)
    setAviso("")
    setAvisoQuantidade("")
  }

  function alterar(indice: number, parcial: Partial<ItemDaReceita>) {
    onChange(itens.map((item, n) => (n === indice ? { ...item, ...parcial } : item)))
  }

  function mover(indice: number, para: number) {
    const copia = [...itens]
    ;[copia[para], copia[indice]] = [copia[indice]!, copia[para]!]
    onChange(copia.map((x, ordem) => ({ ...x, ordem })))
  }

  return (
    <>
      <Heading level={2}>2. Itens da receita</Heading>
      <section className="pratio-linha-de-campos pratio-linha-de-campos--adicionar" id={idDoCampo("itens")}>
        <AutocompleteDeReferencia
          label="Insumo ou sub-receita"
          emptySearchText="Nada com esse nome. Cadastre em Insumos."
          value={novoId}
          onChange={(v) => {
            setNovoId(v ?? "")
            setUnidade(insumos.find((i) => i.id === v)?.unidadeBase ?? subReceitas.find((r) => `receita:${r.id}` === v)?.rendimentoUnidade ?? "G")
          }}
          options={[
            ...insumos.map((i) => ({ value: i.id, label: `${i.nome} (${i.tipo.toLowerCase()})` })),
            ...subReceitas.map((r) => ({ value: `receita:${r.id}`, label: `${r.nome} (sub-receita)` })),
          ]}
          status={aviso ? { type: "error", message: aviso } : statusDoCampo(erros, "itens")}
        />
        <NumberInput
          label="Quantidade"
          formatValue={formatarQuantidade}
          value={quantidade}
          onChange={(v) => {
            setQuantidade(v)
            setAvisoQuantidade(v !== null && v <= 0 ? "Informe uma quantidade maior que zero." : "")
          }}
          onEnter={adicionar}
          status={avisoQuantidade ? { type: "error", message: avisoQuantidade } : undefined}
        />
        <Selector label="Unidade" value={unidade} onChange={(v) => v && setUnidade(v as UnidadeDigitada)} options={opcoesDeUnidade} />
        <Button label="Adicionar" variant="secondary" onClick={adicionar} />
      </section>
      {!sub ? (
        <Switch
          label="Novo item em quantidade bruta"
          description="Antes de limpar e descascar; aplica FC no rendimento."
          value={bruta}
          onChange={setBruta}
          size="sm"
        />
      ) : null}
      {itens.length ? (
        <ul className="pratio-lista-de-itens pratio-lista-rolavel" aria-label={`Itens da receita (${itens.length})`}>
          <li className="pratio-linha-item pratio-linha-item--receita pratio-linha-item--cabecalho" aria-hidden="true">
            <Text size="sm" color="secondary">Item ({itens.length})</Text>
            <Text size="sm" color="secondary">Bruta</Text>
            <Text size="sm" color="secondary">Qtde</Text>
            <Text size="sm" color="secondary">Un.</Text>
            <Text size="sm" color="secondary">Ações</Text>
          </li>
          {itens.map((item, indice) => {
            const nome = nomeDe(item)
            const baseDoItem = insumos.find((i) => i.id === item.insumoId)?.unidadeBase ?? subReceitas.find((r) => r.id === item.subReceitaId)?.rendimentoUnidade ?? item.unidade
            return (
              <li key={`${item.insumoId ?? item.subReceitaId}-${indice}`} className="pratio-linha-item pratio-linha-item--receita" id={idDoCampo(`itens.${indice}`)}>
                <VStack gap={0}>
                  <Text>{nome}</Text>
                  {item.subReceitaId ? <Text size="sm" color="secondary">sub-receita</Text> : null}
                </VStack>
                {item.subReceitaId ? (
                  <Text size="sm" color="secondary">—</Text>
                ) : (
                  <Switch
                    label={`Quantidade bruta de ${nome}`}
                    isLabelHidden
                    labelTooltip="Ligada: limpa com FC e aplica cocção. Desligada: já líquida, só cocção."
                    value={item.quantidadeEhBruta}
                    onChange={(quantidadeEhBruta) => alterar(indice, { quantidadeEhBruta })}
                    size="sm"
                  />
                )}
                <NumberInput
                  id={idDoCampo(`itens.${indice}.quantidade`)}
                  label={`Quantidade de ${nome}`}
                  isLabelHidden
                  formatValue={formatarQuantidade}
                  value={item.quantidade}
                  onChange={(v) => alterar(indice, { quantidade: v ?? 0 })}
                  status={
                    statusDoCampo(erros, `itens.${indice}.quantidade`) ??
                    (!(item.quantidade > 0) ? { type: "error", message: "Informe uma quantidade maior que zero." } : undefined)
                  }
                />
                <Selector
                  label={`Unidade de ${nome}`}
                  isLabelHidden
                  value={item.unidade}
                  onChange={(v) => v && alterar(indice, { unidade: v as Unidade })}
                  options={unidadesCompativeis(baseDoItem).map((v) => ({ value: v, label: v }))}
                />
                <HStack gap={1}>
                  <Button label={`Subir ${nome}`} variant="ghost" size="sm" isDisabled={indice === 0} onClick={() => mover(indice, indice - 1)}>Subir</Button>
                  <Button label={`Descer ${nome}`} variant="ghost" size="sm" isDisabled={indice === itens.length - 1} onClick={() => mover(indice, indice + 1)}>Descer</Button>
                  <Button label={`Remover ${nome}`} variant="ghost" size="sm" onClick={() => onChange(removerItem(itens, indice))}>Remover</Button>
                </HStack>
              </li>
            )
          })}
        </ul>
      ) : (
        <Text color="secondary">Nenhum item ainda. O custo aparece no resumo ao adicionar o primeiro.</Text>
      )}
    </>
  )
}
