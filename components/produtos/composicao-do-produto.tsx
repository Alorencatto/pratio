"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import { Heading, Text } from "@astryxdesign/core/Text"
import { useState } from "react"

import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"

import {
  criarItemDeComposicao,
  formatarQuantidade,
  removerItem,
  unidadeAoEscolher,
  unidadesCompativeis,
  type ItemDeComposicao,
  type OpcaoDeComposicao,
  type Unidade,
} from "./composicao"

const ROTULO_TIPO: Record<string, string> = { INSUMO: "insumo", RECEITA: "receita", EMBALAGEM: "embalagem" }

interface Props {
  opcoes: OpcaoDeComposicao[]
  itens: ItemDeComposicao[]
  onChange: (itens: ItemDeComposicao[]) => void
  tempoPreparoMin: number
  onTempoPreparo: (minutos: number) => void
  erros: ErroDeCampo[]
}

/** Passo 2: composição. Linha de inclusão com quantidade e unidade juntas; lista rola na própria região. */
export function ComposicaoDoProduto({ opcoes, itens, onChange, tempoPreparoMin, onTempoPreparo, erros }: Props) {
  const [novoId, setNovoId] = useState("")
  const [quantidade, setQuantidade] = useState<number | null>(null)
  const [unidade, setUnidade] = useState<Unidade>("G")
  const [aviso, setAviso] = useState("")
  const escolhida = opcoes.find((o) => o.id === novoId)
  const nomeDe = (item: ItemDeComposicao) => opcoes.find((o) => o.id === (item.insumoId ?? item.receitaId))?.nome ?? "Item"

  function adicionar() {
    if (!escolhida) return setAviso("Escolha um insumo ou receita para adicionar.")
    const item = criarItemDeComposicao(escolhida, quantidade ?? 0, unidade, itens.length)
    if (!item) return setAviso(`Informe uma quantidade maior que zero de ${escolhida.nome}.`)
    onChange([...itens, item])
    setNovoId("")
    setUnidade("G")
    setQuantidade(null)
    setAviso("")
  }

  function alterar(indice: number, parcial: Partial<ItemDeComposicao>) {
    onChange(itens.map((item, n) => (n === indice ? { ...item, ...parcial } : item)))
  }

  const statusItens = statusDoCampo(erros, "itens")

  return (
    <>
      <Heading level={2}>2. Composição</Heading>
      <section className="pratio-linha-de-campos pratio-linha-de-campos--adicionar" id={idDoCampo("itens")}>
        <AutocompleteDeReferencia
          label="Insumo ou receita"
          emptySearchText="Nada com esse nome. Cadastre em Insumos ou Receitas."
          value={novoId}
          onChange={(v) => {
            setNovoId(v ?? "")
            setUnidade(unidadeAoEscolher(opcoes.find((o) => o.id === v), unidade))
          }}
          options={opcoes.map((o) => ({ value: o.id, label: `${o.nome} (${ROTULO_TIPO[o.tipo] ?? o.tipo.toLowerCase()})` }))}
          status={aviso ? { type: "error", message: aviso } : statusItens}
        />
        <NumberInput label="Quantidade" min={0.001} formatValue={formatarQuantidade} value={quantidade} onChange={setQuantidade} onEnter={adicionar} />
        <Selector
          label="Unidade"
          value={unidade}
          onChange={(v) => v && setUnidade(v as Unidade)}
          options={(escolhida ? unidadesCompativeis(escolhida.unidade) : ["G", "KG", "ML", "L", "UN"]).map((v) => ({ value: v, label: v }))}
        />
        <Button label="Adicionar" variant="secondary" onClick={adicionar} />
      </section>
      {itens.length ? (
        <>
          <ul className="pratio-lista-de-itens pratio-lista-rolavel" aria-label={`Itens da composição (${itens.length})`}>
            <li className="pratio-linha-item pratio-linha-item--cabecalho" aria-hidden="true">
              <Text size="sm" color="secondary">Item ({itens.length})</Text>
              <Text size="sm" color="secondary">Quantidade</Text>
              <Text size="sm" color="secondary">Unidade</Text>
              <Text size="sm" color="secondary">Ação</Text>
            </li>
            {itens.map((item, indice) => {
              const nome = nomeDe(item)
              const opcao = opcoes.find((o) => o.id === (item.insumoId ?? item.receitaId))
              return (
                <li key={`${item.insumoId ?? item.receitaId}-${indice}`} className="pratio-linha-item" id={idDoCampo(`itens.${indice}`)}>
                  <Text>{nome}</Text>
                  <NumberInput
                    id={idDoCampo(`itens.${indice}.quantidade`)}
                    label={`Quantidade de ${nome}`}
                    isLabelHidden
                    min={0.001}
                    formatValue={formatarQuantidade}
                    value={item.quantidade}
                    onChange={(v) => alterar(indice, { quantidade: v ?? 0 })}
                    status={statusDoCampo(erros, `itens.${indice}.quantidade`)}
                  />
                  <Selector
                    label={`Unidade de ${nome}`}
                    isLabelHidden
                    value={item.unidade}
                    onChange={(v) => v && alterar(indice, { unidade: v as Unidade })}
                    options={unidadesCompativeis(opcao?.unidade ?? item.unidade).map((v) => ({ value: v, label: v }))}
                  />
                  <Button label={`Remover ${nome}`} variant="ghost" onClick={() => onChange(removerItem(itens, indice))}>
                    Remover
                  </Button>
                </li>
              )
            })}
          </ul>
        </>
      ) : (
        <Text color="secondary">Nenhum item ainda. O custo aparece no resumo ao adicionar o primeiro.</Text>
      )}
      <section className="pratio-linha-de-campos">
        <NumberInput
          id={idDoCampo("tempoPreparoMin")}
          label="Tempo de preparo por unidade (min)"
          description="Entra no custo como mão de obra."
          min={0}
          isIntegerOnly
          value={tempoPreparoMin}
          onChange={(v) => onTempoPreparo(v ?? 0)}
          status={statusDoCampo(erros, "tempoPreparoMin")}
        />
      </section>
    </>
  )
}
