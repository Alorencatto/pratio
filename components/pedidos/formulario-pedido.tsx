"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput"
import { DateInput } from "@astryxdesign/core/DateInput"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { List, ListItem } from "@astryxdesign/core/List"
import { NumberInput } from "@astryxdesign/core/NumberInput"
import { Selector } from "@astryxdesign/core/Selector"
import { TextArea } from "@astryxdesign/core/TextArea"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { CampoMoeda } from "@/components/comuns/campo-moeda"
import { formatarEnderecoResumo } from "@/lib/domain/cliente"
import { atualizar, consultar, ErroApi, postar } from "@/lib/http/cliente"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
interface Produto { id: string; nome: string; precoVendaCentavos: number; ativo: boolean }
interface EnderecoSalvo { id: string; apelido: string | null; logradouro: string; numero: string | null; complemento: string | null; bairro: string; cidade: string; uf: string; cep: string | null; referencia: string | null; padrao: boolean }
interface Cliente { id: string; nome: string; telefone: string; enderecos?: EnderecoSalvo[]; enderecoPadrao?: EnderecoSalvo | null }
interface Item { produtoId: string; quantidade: number; observacao?: string }
interface InicialPedido { cliente: Cliente; itens: Item[]; tipoEntrega: string; dataEntrega: string; janelaInicio?: string | null; janelaFim?: string | null; taxaEntregaCentavos: number; descontoCentavos: number; descontoMotivo: string | null; observacoes: string | null; enderecoEntrega: { logradouro: string; numero?: string; bairro: string; cidade: string; uf: string } | null }

const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v / 100)
const hojeLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` }

export function FormularioPedido({ produtos, taxaPadrao, inicial, clienteInicial, id }: { produtos: Produto[]; taxaPadrao: number; inicial?: InicialPedido; clienteInicial?: Cliente; id?: string }) {
  const router = useRouter()
  const clienteBase = inicial?.cliente ?? clienteInicial ?? null
  const endPadraoInicial = clienteBase?.enderecos?.find((e) => e.padrao) ?? clienteBase?.enderecos?.[0] ?? clienteBase?.enderecoPadrao ?? null

  const [clientes, setClientes] = useState<Cliente[]>([])
  const [cliente, setCliente] = useState<Cliente | null>(clienteBase)
  const [enderecosCliente, setEnderecosCliente] = useState<EnderecoSalvo[]>(clienteBase?.enderecos ?? (endPadraoInicial ? [endPadraoInicial] : []))
  const [buscaCliente, setBuscaCliente] = useState(clienteBase?.nome ?? "")
  const [novoNome, setNovoNome] = useState(""), [novoTelefone, setNovoTelefone] = useState(""), [novoProdutoBusca, setNovoProdutoBusca] = useState("")
  const [itens, setItens] = useState<Item[]>(inicial?.itens ?? [])
  const [tipoEntrega, setTipoEntrega] = useState(inicial?.tipoEntrega ?? "RETIRADA")
  const [dataEntrega, setDataEntrega] = useState(inicial?.dataEntrega ?? hojeLocal())
  const [janelaInicio, setJanelaInicio] = useState(inicial?.janelaInicio ?? "")
  const [janelaFim, setJanelaFim] = useState(inicial?.janelaFim ?? "")
  const [taxa, setTaxa] = useState(inicial?.taxaEntregaCentavos ?? taxaPadrao)
  const [descontoTipo, setDescontoTipo] = useState("VALOR"), [descontoValor, setDescontoValor] = useState(inicial?.descontoCentavos ?? 0), [descontoMotivo, setDescontoMotivo] = useState(inicial?.descontoMotivo ?? "")
  const [logradouro, setLogradouro] = useState(inicial?.enderecoEntrega?.logradouro ?? endPadraoInicial?.logradouro ?? "")
  const [numero, setNumero] = useState(inicial?.enderecoEntrega?.numero ?? endPadraoInicial?.numero ?? "")
  const [bairro, setBairro] = useState(inicial?.enderecoEntrega?.bairro ?? endPadraoInicial?.bairro ?? "")
  const [cidade, setCidade] = useState(inicial?.enderecoEntrega?.cidade ?? endPadraoInicial?.cidade ?? "")
  const [uf, setUf] = useState(inicial?.enderecoEntrega?.uf ?? endPadraoInicial?.uf ?? "SP")
  const [confirmar, setConfirmar] = useState(false), [observacoes, setObservacoes] = useState(inicial?.observacoes ?? ""), [erro, setErro] = useState(""), [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (id) return
    const timer = setTimeout(async () => {
      try {
        const r = await consultar<{ itens: Cliente[] }>(`/api/v1/clientes?limite=20${buscaCliente ? `&busca=${encodeURIComponent(buscaCliente)}` : ""}`)
        setClientes(r.itens)
      } catch {
        setErro("Não foi possível buscar clientes.")
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [buscaCliente, id])

  function aplicarEndereco(end: EnderecoSalvo) {
    setLogradouro(end.logradouro)
    setNumero(end.numero ?? "")
    setBairro(end.bairro)
    setCidade(end.cidade)
    setUf(end.uf)
  }

  async function selecionarCliente(c: Cliente) {
    setCliente(c)
    setBuscaCliente(c.nome)
    try {
      const detalhe = await consultar<Cliente>(`/api/v1/clientes/${c.id}`)
      const lista = detalhe.enderecos ?? []
      setEnderecosCliente(lista)
      const padrao = lista.find((e) => e.padrao) ?? lista[0]
      if (padrao) aplicarEndereco(padrao)
    } catch {
      if (c.enderecoPadrao) {
        setEnderecosCliente([c.enderecoPadrao])
        aplicarEndereco(c.enderecoPadrao)
      }
    }
  }

  const quantiaSubtotal = itens.reduce((s, i) => { const p = produtos.find((x) => x.id === i.produtoId); return s + (p?.precoVendaCentavos ?? 0) * i.quantidade }, 0)
  const descontoCentavos = Math.min(quantiaSubtotal, descontoTipo === "VALOR" ? descontoValor : Math.round(quantiaSubtotal * descontoValor / 100))
  const total = quantiaSubtotal - descontoCentavos + (tipoEntrega === "ENTREGA" ? taxa : 0)

  function adicionarProduto(produtoId: string) { setItens((lista) => { const existente = lista.find((i) => i.produtoId === produtoId); return existente ? lista.map((i) => i.produtoId === produtoId ? { ...i, quantidade: i.quantidade + 1 } : i) : [...lista, { produtoId, quantidade: 1 }] }) }
  function ajustarQuantidade(produtoId: string, quantidade: number) { setItens((lista) => quantidade < 1 ? lista.filter((i) => i.produtoId !== produtoId) : lista.map((i) => i.produtoId === produtoId ? { ...i, quantidade } : i)) }

  async function criarCliente() {
    setErro("")
    try {
      const c = await postar<Cliente>("/api/v1/clientes", { nome: novoNome, telefone: novoTelefone })
      setCliente(c)
      setEnderecosCliente([])
      setBuscaCliente(c.nome)
      setNovoNome("")
      setNovoTelefone("")
    } catch (e) {
      if (e instanceof ErroApi && e.code === "TELEFONE_EM_USO") {
        const r = await consultar<{ itens: Cliente[] }>(`/api/v1/clientes?busca=${encodeURIComponent(novoTelefone)}`)
        if (r.itens[0]) {
          await selecionarCliente(r.itens[0])
          setErro("Telefone já cadastrado; selecionamos o cliente existente.")
          return
        }
      }
      setErro(e instanceof Error ? e.message : "Não foi possível criar o cliente.")
    }
  }

  async function salvar() {
    setErro(""); setSalvando(true)
    const desconto = descontoValor > 0 ? { desconto: descontoTipo === "VALOR" ? { tipo: "VALOR", centavos: descontoValor } : { tipo: "PERCENTUAL", percent: descontoValor }, descontoMotivo } : {}
    try {
      if (!cliente) throw new Error("Selecione ou cadastre um cliente.")
      if (!itens.length) throw new Error("Adicione ao menos um produto.")
      const corpo = {
        itens,
        tipoEntrega,
        dataEntrega,
        janelaInicio: tipoEntrega === "ENTREGA" && janelaInicio.trim() ? janelaInicio.trim() : undefined,
        janelaFim: tipoEntrega === "ENTREGA" && janelaFim.trim() ? janelaFim.trim() : undefined,
        taxaEntregaCentavos: tipoEntrega === "ENTREGA" ? taxa : 0,
        ...(tipoEntrega === "ENTREGA" ? { enderecoEntrega: { logradouro, numero: numero || undefined, bairro, cidade, uf } } : {}),
        ...desconto,
        observacoes,
      }
      if (id) await atualizar(`/api/v1/pedidos/${id}`, corpo)
      else await postar("/api/v1/pedidos", { clienteId: cliente.id, ...corpo, confirmarAoCriar: confirmar })
      router.push(id ? `/pedidos/${id}` : "/pedidos"); router.refresh()
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o pedido.")
    } finally {
      setSalvando(false)
    }
  }

  const disponiveis = produtos.filter((p) => p.ativo && p.nome.toLocaleLowerCase().includes(novoProdutoBusca.toLocaleLowerCase()))

  return (
    <Layout
      contentWidth={1080}
      header={<LayoutHeader hasDivider><Heading level={1}>{id ? "Editar pedido" : "Novo pedido"}</Heading></LayoutHeader>}
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {erro ? <Banner status="error" title="Revise os dados do pedido" description={erro} collapsible={false} /> : null}
            {!id ? <Banner status="info" title="Pedido manual" description="Regras de prazo, pedido mínimo, retirada, entrega e capacidade da vitrine não bloqueiam este cadastro. Confirme a disponibilidade antes de aceitar o pedido." collapsible={false} /> : null}

            <Card>
              <VStack gap={3}>
                <Heading level={2}>Cliente</Heading>
                {id ? (
                  <Text>Cliente: {cliente?.nome} · {cliente?.telefone}</Text>
                ) : (
                  <>
                    <TextInput label="Buscar cliente por nome ou telefone" value={buscaCliente} onChange={(v) => { setBuscaCliente(v); setCliente(null); setEnderecosCliente([]) }} placeholder="Nome ou telefone" type="search" />
                    {cliente ? (
                      <Text>Selecionado: {cliente.nome} · {cliente.telefone}</Text>
                    ) : clientes.length ? (
                      <List hasDividers>{clientes.map((c) => <ListItem key={c.id} label={c.nome} description={c.telefone} onClick={() => void selecionarCliente(c)} />)}</List>
                    ) : buscaCliente.length > 1 ? (
                      <EmptyState title="Cliente não encontrado" description="Cadastre os dados abaixo para continuar." isCompact />
                    ) : null}
                    <HStack gap={2} wrap="wrap">
                      <TextInput label="Nome do novo cliente" value={novoNome} onChange={setNovoNome} />
                      <TextInput label="Telefone com DDD" type="tel" value={novoTelefone} onChange={setNovoTelefone} />
                      <Button label="Cadastrar cliente" variant="secondary" onClick={() => void criarCliente()} />
                    </HStack>
                  </>
                )}
              </VStack>
            </Card>

            <Card>
              <VStack gap={3}>
                <Heading level={2}>Produtos</Heading>
                <TextInput label="Buscar produto" value={novoProdutoBusca} onChange={setNovoProdutoBusca} type="search" placeholder="Filtrar produtos" />
                {disponiveis.length ? (
                  <List hasDividers>{disponiveis.map((p) => <ListItem key={p.id} label={p.nome} description={brl(p.precoVendaCentavos)} endContent={<Button label="Adicionar" size="sm" variant="secondary" onClick={() => adicionarProduto(p.id)} />} />)}</List>
                ) : (
                  <EmptyState title="Nenhum produto encontrado" description="Cadastre e ative produtos antes de criar pedidos." isCompact />
                )}
                {itens.map((i) => {
                  const p = produtos.find((x) => x.id === i.produtoId)!
                  return (
                    <HStack key={i.produtoId} gap={2} vAlign="center">
                      <Text>{p.nome} · {brl(p.precoVendaCentavos)} cada</Text>
                      <NumberInput label={`Quantidade de ${p.nome}`} min={1} max={999} isIntegerOnly value={i.quantidade} onChange={(v) => ajustarQuantidade(i.produtoId, v)} />
                      <Button label="Remover" variant="ghost" onClick={() => ajustarQuantidade(i.produtoId, 0)} />
                    </HStack>
                  )
                })}
              </VStack>
            </Card>

            <Card>
              <VStack gap={3}>
                <Heading level={2}>Entrega e desconto</Heading>
                <HStack gap={3} wrap="wrap">
                  <Selector label="Forma" value={tipoEntrega} onChange={(v) => setTipoEntrega(v ?? "RETIRADA")} options={[{ value: "RETIRADA", label: "Retirada" }, { value: "ENTREGA", label: "Entrega" }]} />
                  <DateInput label="Data de entrega" value={dataEntrega as DataAstryx} onChange={(v) => v && setDataEntrega(v)} min={hojeLocal() as DataAstryx} presentation="adaptive-bottom-sheet" />
                  {tipoEntrega === "ENTREGA" ? <CampoMoeda label="Taxa de entrega" value={taxa} onChange={setTaxa} /> : null}
                </HStack>

                {tipoEntrega === "ENTREGA" ? (
                  <VStack gap={3}>
                    <HStack gap={3} wrap="wrap">
                      <TextInput label="Janela início (HH:MM)" placeholder="11:00" value={janelaInicio} onChange={setJanelaInicio} />
                      <TextInput label="Janela fim (HH:MM)" placeholder="12:00" value={janelaFim} onChange={setJanelaFim} />
                    </HStack>
                    {enderecosCliente.length > 0 ? (
                      <Selector
                        label="Usar endereço salvo do cliente"
                        value=""
                        onChange={(idEnd) => {
                          const escolhido = enderecosCliente.find((e) => e.id === idEnd)
                          if (escolhido) aplicarEndereco(escolhido)
                        }}
                        options={enderecosCliente.map((e) => ({
                          value: e.id,
                          label: `${e.apelido ? `${e.apelido}: ` : ""}${formatarEnderecoResumo(e)}`,
                        }))}
                      />
                    ) : null}
                    <HStack gap={3} wrap="wrap">
                      <TextInput label="Logradouro" value={logradouro} onChange={setLogradouro} />
                      <TextInput label="Número" value={numero} onChange={setNumero} />
                      <TextInput label="Bairro" value={bairro} onChange={setBairro} />
                      <TextInput label="Cidade" value={cidade} onChange={setCidade} />
                      <TextInput label="UF" value={uf} onChange={setUf} />
                    </HStack>
                  </VStack>
                ) : null}

                <HStack gap={3} wrap="wrap">
                  <Selector label="Tipo de desconto" value={descontoTipo} onChange={(v) => setDescontoTipo(v ?? "VALOR")} options={[{ value: "VALOR", label: "Valor em reais" }, { value: "PERCENTUAL", label: "Percentual" }]} />
                  {descontoTipo === "VALOR" ? <CampoMoeda label="Desconto" value={descontoValor} onChange={setDescontoValor} /> : <NumberInput label="Desconto (%)" min={0} max={100} value={descontoValor} onChange={setDescontoValor} />}
                  {descontoValor > 0 ? <TextInput label="Motivo do desconto" value={descontoMotivo} onChange={setDescontoMotivo} /> : null}
                </HStack>
                <TextArea label="Observações" value={observacoes} onChange={setObservacoes} maxLength={500} />
                {!id ? <CheckboxInput label="Criar já confirmado" value={confirmar} onChange={setConfirmar} description="Por padrão o pedido começa como pendente." /> : null}
              </VStack>
            </Card>

            <Card>
              <VStack gap={3}>
                <Heading level={2}>Resumo do pedido</Heading>
                {itens.length ? <List hasDividers>{itens.map((i) => { const p = produtos.find((x) => x.id === i.produtoId)!; return <ListItem key={i.produtoId} label={`${i.quantidade} × ${p.nome}`} description={brl(i.quantidade * p.precoVendaCentavos)} /> })}</List> : <Text>Adicione produtos para ver o resumo.</Text>}
                <Text>Subtotal: {brl(quantiaSubtotal)}</Text>
                <Text>Desconto: −{brl(descontoCentavos)}</Text>
                {tipoEntrega === "ENTREGA" ? <Text>Entrega: {brl(taxa)}</Text> : null}
                <Heading level={3}>Total: {brl(total)}</Heading>
              </VStack>
            </Card>

            <Button label={id ? "Salvar alterações" : "Criar pedido"} variant="primary" isLoading={salvando} onClick={() => void salvar()} />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
