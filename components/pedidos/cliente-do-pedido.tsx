"use client"

import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { useEffect, useState } from "react"

import { idDoCampo, statusDoCampo, type ErroDeCampo } from "@/components/comuns/erros-de-campo"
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
  const [busca, setBusca] = useState(cliente?.nome ?? "")
  const [clientes, setClientes] = useState<ClienteDoPedido[]>([])
  const [novoNome, setNovoNome] = useState("")
  const [novoTelefone, setNovoTelefone] = useState("")
  const [aviso, setAviso] = useState("")
  const [criando, setCriando] = useState(false)

  useEffect(() => {
    if (fixo || cliente) return
    const timer = setTimeout(async () => {
      try {
        const r = await consultar<{ itens: ClienteDoPedido[] }>(`/api/v1/clientes?limite=20${busca ? `&busca=${encodeURIComponent(busca)}` : ""}`)
        setClientes(r.itens)
      } catch {
        setAviso("Não foi possível buscar clientes. Tente de novo.")
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [busca, fixo, cliente])

  async function selecionar(c: ClienteDoPedido) {
    setBusca(c.nome)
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
      setBusca(c.nome)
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
        <Button label="Trocar cliente" variant="ghost" size="sm" onClick={() => { setBusca(""); onSelecionar(null, []) }} />
        {aviso ? <Text size="sm" color="secondary">{aviso}</Text> : null}
      </HStack>
    )
  }

  return (
    <>
      <TextInput
        id={idDoCampo("clienteId")}
        label="Cliente"
        description="Busque por nome ou telefone."
        type="search"
        autoComplete="off"
        value={busca}
        onChange={setBusca}
        status={statusDoCampo(erros, "clienteId")}
      />
      {clientes.length ? (
        <section className="pratio-lista-rolavel pratio-lista-rolavel--curta" aria-label="Clientes encontrados">
          <List hasDividers>
            {clientes.map((c) => <ListItem key={c.id} label={c.nome} description={c.telefone} onClick={() => void selecionar(c)} />)}
          </List>
        </section>
      ) : busca.length > 1 ? (
        <Text size="sm" color="secondary">Nenhum cliente com essa busca. Cadastre abaixo.</Text>
      ) : null}
      <section className="pratio-linha-de-campos pratio-linha-de-campos--nome-3" aria-label="Cadastrar cliente novo">
        <TextInput label="Nome do novo cliente" autoComplete="off" value={novoNome} onChange={setNovoNome} />
        <TextInput label="Telefone com DDD" type="tel" autoComplete="off" value={novoTelefone} onChange={setNovoTelefone} />
        <Button label="Cadastrar cliente" variant="secondary" isLoading={criando} onClick={() => void cadastrar()} />
      </section>
      {aviso ? <Text size="sm" color="secondary">{aviso}</Text> : null}
    </>
  )
}
