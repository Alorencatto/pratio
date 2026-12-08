"use client"

import { Button } from "@astryxdesign/core/Button"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { Typeahead, TypeaheadItem } from "@astryxdesign/core/Typeahead"
import { Heading, Text } from "@astryxdesign/core/Text"
import { useEffect, useMemo, useRef, useState } from "react"

import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { consultar } from "@/lib/http/cliente"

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

const ROTULO_TIPO: Record<string, string> = { INGREDIENTE: "insumo", INSUMO: "insumo", RECEITA: "receita", EMBALAGEM: "embalagem", OUTRO: "outro" }

interface Props {
  titulo?: string
  opcoesIniciais: OpcaoDeComposicao[]
  itens: ItemDeComposicao[]
  onChange: (itens: ItemDeComposicao[]) => void
  onOpcaoConhecida?: (opcao: OpcaoDeComposicao) => void
  tempoPreparoMin: number
  onTempoPreparo: (minutos: number) => void
  erros: ErroDeCampo[]
  onContinuar?: () => void
  rotuloContinuar?: string
  salvandoContinuar?: boolean
}

/** Passo 2: composição com busca no servidor (insumos + receitas). */
export function ComposicaoDoProduto({
  titulo = "2. Composição",
  opcoesIniciais,
  itens,
  onChange,
  onOpcaoConhecida,
  tempoPreparoMin,
  onTempoPreparo,
  erros,
  onContinuar,
  rotuloContinuar,
  salvandoContinuar,
}: Props) {
  const [novoId, setNovoId] = useState("")
  const [quantidade, setQuantidade] = useState<number | null>(null)
  const [unidade, setUnidade] = useState<Unidade>("G")
  const [aviso, setAviso] = useState("")
  const [avisoQuantidade, setAvisoQuantidade] = useState("")
  const [cache, setCache] = useState<OpcaoDeComposicao[]>(opcoesIniciais)
  const cacheRef = useRef(cache)
  useEffect(() => { cacheRef.current = cache }, [cache])
  const mapa = useMemo(() => new Map(cache.map((o) => [o.id, o])), [cache])
  const escolhida = mapa.get(novoId)
  const nomeDe = (item: ItemDeComposicao) => mapa.get(item.insumoId ?? item.receitaId ?? "")?.nome ?? "Item"

  const fonte = useMemo(() => ({
    bootstrap: async () => cacheRef.current.map((o) => ({ id: o.id, label: `${o.nome} (${ROTULO_TIPO[o.tipo] ?? o.tipo.toLowerCase()})`, opcao: o })),
    async search(busca: string) {
      const query = new URLSearchParams({ limite: "15", ativo: "true" })
      if (busca.trim()) query.set("busca", busca.trim().slice(0, 80))
      const [insumos, receitas] = await Promise.all([
        consultar<{ itens: Array<{ id: string; nome: string; tipo: string; unidadeBase: Unidade }> }>(`/api/v1/insumos?${query}`),
        consultar<{ itens: Array<{ id: string; nome: string; rendimentoUnidade: Unidade }> }>(`/api/v1/receitas?${query}`),
      ])
      const encontradas: OpcaoDeComposicao[] = [
        ...insumos.itens.map((i) => ({ id: i.id, nome: i.nome, tipo: i.tipo, unidade: i.unidadeBase })),
        ...receitas.itens.map((r) => ({ id: r.id, nome: r.nome, tipo: "RECEITA", unidade: r.rendimentoUnidade })),
      ]
      setCache((atuais) => {
        const porId = new Map(atuais.map((o) => [o.id, o]))
        for (const o of encontradas) porId.set(o.id, o)
        return [...porId.values()]
      })
      return encontradas.map((o) => ({ id: o.id, label: `${o.nome} (${ROTULO_TIPO[o.tipo] ?? o.tipo.toLowerCase()})`, opcao: o }))
    },
  }), [])

  function lembrar(opcao: OpcaoDeComposicao) {
    setCache((atuais) => (atuais.some((o) => o.id === opcao.id) ? atuais : [...atuais, opcao]))
    onOpcaoConhecida?.(opcao)
  }

  function adicionar() {
    setAviso("")
    setAvisoQuantidade("")
    if (!escolhida) return setAviso("Escolha um insumo ou receita para adicionar.")
    if (quantidade === null || !(quantidade > 0)) {
      return setAvisoQuantidade("Informe uma quantidade maior que zero.")
    }
    const item = criarItemDeComposicao(escolhida, quantidade, unidade, itens.length)
    if (!item) return setAvisoQuantidade("Informe uma quantidade maior que zero.")
    lembrar(escolhida)
    onChange([...itens, item])
    setNovoId("")
    setUnidade("G")
    setQuantidade(null)
    setAviso("")
    setAvisoQuantidade("")
  }

  function alterar(indice: number, parcial: Partial<ItemDeComposicao>) {
    onChange(itens.map((item, n) => (n === indice ? { ...item, ...parcial } : item)))
  }

  const statusItens = statusDoCampo(erros, "itens")

  return (
    <>
      <Heading level={2}>{titulo}</Heading>
      <section className="pratio-linha-de-campos pratio-linha-de-campos--adicionar" id={idDoCampo("itens")}>
        <Typeahead
          label="Insumo ou receita"
          placeholder="Buscar pelo nome"
          emptySearchText="Nada com esse nome. Cadastre em Insumos ou Receitas."
          value={escolhida ? { id: escolhida.id, label: `${escolhida.nome} (${ROTULO_TIPO[escolhida.tipo] ?? escolhida.tipo.toLowerCase()})`, opcao: escolhida } : null}
          onChange={(item) => {
            const opcao = item?.opcao as OpcaoDeComposicao | undefined
            setNovoId(opcao?.id ?? "")
            if (opcao) {
              lembrar(opcao)
              setUnidade(unidadeAoEscolher(opcao, unidade))
            }
          }}
          searchSource={fonte}
          hasEntriesOnFocus
          status={aviso ? { type: "error", message: aviso } : statusItens}
          renderItem={(item) => <TypeaheadItem item={item} />}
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
        <Selector
          label="Unidade"
          value={unidade}
          onChange={(v) => v && setUnidade(v as Unidade)}
          options={(escolhida ? unidadesCompativeis(escolhida.unidade) : ["G", "KG", "ML", "L", "UN"]).map((v) => ({ value: v, label: v }))}
        />
        <Button label="Adicionar" variant="secondary" onClick={adicionar} />
      </section>
      {itens.length ? (
        <ul className="pratio-lista-de-itens pratio-lista-rolavel" aria-label={`Itens da composição (${itens.length})`}>
          <li className="pratio-linha-item pratio-linha-item--cabecalho" aria-hidden="true">
            <Text size="sm" color="secondary">Item ({itens.length})</Text>
            <Text size="sm" color="secondary">Quantidade</Text>
            <Text size="sm" color="secondary">Unidade</Text>
            <Text size="sm" color="secondary">Ação</Text>
          </li>
          {itens.map((item, indice) => {
            const nome = nomeDe(item)
            const opcao = mapa.get(item.insumoId ?? item.receitaId ?? "")
            return (
              <li key={`${item.insumoId ?? item.receitaId}-${indice}`} className="pratio-linha-item" id={idDoCampo(`itens.${indice}`)}>
                <Text>{nome}</Text>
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
                  options={unidadesCompativeis(opcao?.unidade ?? item.unidade).map((v) => ({ value: v, label: v }))}
                />
                <Button label={`Remover ${nome}`} variant="ghost" onClick={() => onChange(removerItem(itens, indice))}>
                  Remover
                </Button>
              </li>
            )
          })}
        </ul>
      ) : (
        <Text color="secondary">Nenhum item ainda. O custo aparece no resumo ao adicionar o primeiro.</Text>
      )}
      <section className="pratio-linha-de-campos">
        <NumberInput
          id={idDoCampo("tempoPreparoMin")}
          label="Tempo de preparo por unidade (min)"
          description="Entra no custo como mão de obra."
          isIntegerOnly
          value={tempoPreparoMin}
          onChange={(v) => onTempoPreparo(v ?? 0)}
          status={
            statusDoCampo(erros, "tempoPreparoMin") ??
            (tempoPreparoMin < 0 ? { type: "error", message: "O tempo de preparo não pode ser negativo." } : undefined)
          }
        />
      </section>
      {rotuloContinuar && onContinuar ? (
        <Button label={rotuloContinuar} variant="primary" isLoading={salvandoContinuar} onClick={onContinuar} />
      ) : null}
    </>
  )
}
