"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Typeahead, TypeaheadItem } from "@astryxdesign/core/Typeahead"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useMemo, useState } from "react"

import { statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
import { consultar, ErroApi, postar } from "@/lib/http/cliente"

export interface EnderecoSalvo { id: string; apelido: string | null; logradouro: string; numero: string | null; complemento: string | null; bairro: string; cidade: string; uf: string; cep: string | null; referencia: string | null; padrao: boolean }
export interface ClienteDoPedido { id: string; nome: string; telefone: string; enderecos?: EnderecoSalvo[]; enderecoPadrao?: EnderecoSalvo | null }

interface Props {
  cliente: ClienteDoPedido | null
  /** Na edição o cliente é fixo. */
  fixo: boolean
  onSelecionar: (cliente: ClienteDoPedido | null, enderecos: EnderecoSalvo[]) => void
  erros: ErroDeCampo[]
}

/** Passo 1 do pedido: quem é o cliente. Busca por nome ou telefone, ou cadastro rápido na mesma linha. */
export function ClienteDoPedido({ cliente, fixo, onSelecionar, erros }: Props) {
  const [novoNome, setNovoNome] = useState("")
  const [novoTelefone, setNovoTelefone] = useState("")
  const [aviso, setAviso] = useState("")
  const [criando, setCriando] = useState(false)

  const fonte = useMemo(() => ({
    bootstrap: async () => [],
    async search(busca: string) {
      try {
        const query = new URLSearchParams({ limite: "20", ativo: "true" })
        if (busca.trim()) query.set("busca", busca.trim().slice(0, 80))
        const pagina = await consultar<{ itens: ClienteDoPedido[] }>(`/api/v1/clientes?${query}`)
        setAviso("")
        return pagina.itens.map((c) => ({ ...c, label: c.nome }))
      } catch {
        setAviso("Não foi possível buscar clientes. Tente de novo.")
        return []
      }
    },
  }), [])

  async function selecionar(c: ClienteDoPedido) {
    try {
      const detalhe = await consultar<ClienteDoPedido>(`/api/v1/clientes/${c.id}`)
      onSelecionar(c, detalhe.enderecos ?? [])
    } catch {
      onSelecionar(c, c.enderecoPadrao ? [c.enderecoPadrao] : [])
    }
  }

  async function cadastrar() {
    setAviso("")
    if (novoNome.trim().length < 2) return setAviso("Informe o nome do novo cliente, com pelo menos 2 letras.")
    if (novoTelefone.replace(/\D/g, "").length < 10) return setAviso("Informe o telefone com DDD, por exemplo (11) 98888-1234.")
    setCriando(true)
    try {
      const c = await postar<ClienteDoPedido>("/api/v1/clientes", { nome: novoNome, telefone: novoTelefone })
        onSelecionar(c, [])
      setNovoNome("")
      setNovoTelefone("")
    } catch (e) {
      if (e instanceof ErroApi && e.code === "TELEFONE_EM_USO") {
        const r = await consultar<{ itens: ClienteDoPedido[] }>(`/api/v1/clientes?busca=${encodeURIComponent(novoTelefone)}`)
        if (r.itens[0]) {
          await selecionar(r.itens[0])
          setAviso("Esse telefone já estava cadastrado; selecionamos o cliente existente.")
          return
        }
      }
      setAviso(e instanceof Error ? e.message : "Não foi possível cadastrar o cliente. Tente de novo.")
    } finally {
      setCriando(false)
    }
  }

  if (fixo) return <Text>Cliente: {cliente?.nome} · {cliente?.telefone}</Text>

  if (cliente) {
    return (
      <HStack gap={3} vAlign="center" wrap="wrap">
        <Text weight="semibold">Selecionado: {cliente.nome} · {cliente.telefone}</Text>
        <Button label="Trocar cliente" variant="ghost" size="sm" onClick={() => onSelecionar(null, [])} />
        {aviso ? <Text size="sm" color="secondary">{aviso}</Text> : null}
      </HStack>
    )
  }

  return (
    <>
      <Typeahead
        label="Cliente"
        placeholder="Busque por nome ou telefone"
        searchSource={fonte}
        value={null}
        onChange={(c) => { if (c) void selecionar(c) }}
        status={statusDoCampo(erros, "clienteId")}
        emptySearchText="Nenhum cliente encontrado."
        renderItem={(item) => <TypeaheadItem item={item} description={item.telefone} />}
      />
      <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-3" aria-label="Cadastrar cliente novo">
        <TextInput label="Nome do novo cliente" autoComplete="off" value={novoNome} onChange={setNovoNome} />
        <TextInput label="Telefone com DDD" type="tel" autoComplete="off" value={novoTelefone} onChange={setNovoTelefone} />
        <Button label="Cadastrar cliente" variant="secondary" isLoading={criando} onClick={() => void cadastrar()} />
      </section>
      {aviso ? <Text size="sm" color="secondary">{aviso}</Text> : null}
    </>
  )
}
