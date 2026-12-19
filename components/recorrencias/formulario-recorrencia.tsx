"use client"

import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { DateInput } from "@astryxdesign/core/DateInput"
import { Heading } from "@astryxdesign/core/Heading"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import type { ComponentProps } from "react"
import type { ISODateString } from "@/lib/domain/datas"

type DataAstryx = ComponentProps<typeof DateInput>["value"]

export type DadosRecorrencia = {
  nome: string
  clienteId: string
  frequencia: "SEMANAL" | "QUINZENAL" | "MENSAL"
  diasSemana: number[]
  inicio: ISODateString
  fim: ISODateString | null
  tipoEntrega: "RETIRADA" | "ENTREGA"
  enderecoId: string | null
  janelaInicio: string | null
  janelaFim: string | null
  itens: { produtoId: string; quantidade: number }[]
}

const frequencias = [{ value: "SEMANAL", label: "Semanal" }, { value: "QUINZENAL", label: "Quinzenal" }, { value: "MENSAL", label: "Mensal" }]

export function dadosNovos(hoje: ISODateString): DadosRecorrencia {
  return {
    nome: "", clienteId: "", frequencia: "SEMANAL", diasSemana: [], inicio: hoje, fim: null,
    tipoEntrega: "RETIRADA", enderecoId: null, janelaInicio: null, janelaFim: null, itens: [{ produtoId: "", quantidade: 1 }],
  }
}

export function FormularioRecorrencia({ edicao, clientes, produtos, ocupado, aoMudar, aoSalvar, aoFechar }: {
  edicao: { id?: string; dados: DadosRecorrencia }
  clientes: { id: string; nome: string; enderecos: { id: string; apelido: string | null; logradouro: string; numero: string | null }[] }[]
  produtos: { id: string; nome: string }[]
  ocupado: boolean
  aoMudar: (dados: Partial<DadosRecorrencia>) => void
  aoSalvar: () => void
  aoFechar: () => void
}) {
  const d = edicao.dados
  const enderecos = clientes.find(c => c.id === d.clienteId)?.enderecos ?? []
  return (
    <Card><VStack gap={3}>
      <Heading level={2}>{edicao.id ? "Editar recorrência" : "Nova recorrência"}</Heading>
      <Text color="secondary">O pedido nasce pendente, até 24 horas antes do prazo de corte da entrega.</Text>
      <TextInput label="Nome" value={d.nome} onChange={nome => aoMudar({ nome })} />
      <Selector label="Cliente" hasSearch options={clientes.map(c => ({ value: c.id, label: c.nome }))} value={d.clienteId} onChange={clienteId => aoMudar({ clienteId, enderecoId: null })} />
      <Selector label="Frequência" options={frequencias} value={d.frequencia} onChange={v => aoMudar({ frequencia: v as DadosRecorrencia["frequencia"] })} />
      <HStack gap={2} wrap="wrap">
        <DateInput label="Início" value={d.inicio as DataAstryx} onChange={inicio => inicio && aoMudar({ inicio: inicio as ISODateString })} />
        <DateInput label="Fim opcional" hasClear value={(d.fim ?? undefined) as DataAstryx} onChange={fim => aoMudar({ fim: (fim as ISODateString | undefined) ?? null })} />
      </HStack>
      {d.frequencia !== "MENSAL" && <HStack gap={2} wrap="wrap">
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((dia, i) =>
          <Button key={dia} label={dia} aria-pressed={d.diasSemana.includes(i)} variant={d.diasSemana.includes(i) ? "primary" : "secondary"}
            onClick={() => aoMudar({ diasSemana: d.diasSemana.includes(i) ? d.diasSemana.filter(n => n !== i) : [...d.diasSemana, i] })} />)}
      </HStack>}
      <Selector label="Modalidade" options={[{ value: "RETIRADA", label: "Retirada" }, { value: "ENTREGA", label: "Entrega" }]}
        value={d.tipoEntrega} onChange={v => aoMudar({ tipoEntrega: v as DadosRecorrencia["tipoEntrega"], enderecoId: null })} />
      {d.tipoEntrega === "ENTREGA" && <Selector label="Endereço" options={enderecos.map(e => ({ value: e.id, label: e.apelido || [e.logradouro, e.numero].filter(Boolean).join(", ") }))}
        value={d.enderecoId ?? undefined} onChange={enderecoId => aoMudar({ enderecoId })} />}
      <HStack gap={2} wrap="wrap">
        <TextInput label="Início da janela (HH:MM)" value={d.janelaInicio ?? ""} onChange={v => aoMudar({ janelaInicio: v || null })} />
        <TextInput label="Fim da janela (HH:MM)" value={d.janelaFim ?? ""} onChange={v => aoMudar({ janelaFim: v || null })} />
      </HStack>
      {d.itens.map((item, i) => {
        const mudarItem = (novo: Partial<typeof item>) => aoMudar({ itens: d.itens.map((atual, indice) => indice === i ? { ...atual, ...novo } : atual) })
        return <HStack key={i} gap={2} wrap="wrap">
          <Selector label={`Produto ${i + 1}`} options={produtos.map(p => ({ value: p.id, label: p.nome }))} hasSearch value={item.produtoId} onChange={produtoId => mudarItem({ produtoId })} />
          <TextInput label={`Quantidade ${i + 1}`} value={String(item.quantidade || "")} onChange={v => mudarItem({ quantidade: Number(v) })} />
          <Button label={`Remover item ${i + 1}`} variant="secondary" isDisabled={d.itens.length < 2} onClick={() => aoMudar({ itens: d.itens.filter((_, indice) => indice !== i) })} />
        </HStack>
      })}
      <Button label="Adicionar produto" variant="secondary" isDisabled={d.itens.length >= 50} onClick={() => aoMudar({ itens: [...d.itens, { produtoId: "", quantidade: 1 }] })} />
      {edicao.id && <Text>As alterações valem apenas para ocorrências ainda não geradas.</Text>}
      <HStack gap={2} wrap="wrap">
        <Button label="Salvar recorrência" isDisabled={ocupado} onClick={aoSalvar} />
        <Button label="Fechar edição" variant="secondary" isDisabled={ocupado} onClick={aoFechar} />
      </HStack>
    </VStack></Card>
  )
}
