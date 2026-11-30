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
import { atualizar, consultar, ErroApi, postar } from "@/lib/http/cliente"

type DataAstryx = `${number}${number}${number}${number}-${number}${number}-${number}${number}`
interface Produto { id: string; nome: string; precoVendaCentavos: number; ativo: boolean }
interface Cliente { id: string; nome: string; telefone: string }
interface Item { produtoId: string; quantidade: number; observacao?: string }
interface InicialPedido { cliente: Cliente; itens: Item[]; tipoEntrega: string; dataEntrega: string; taxaEntregaCentavos: number; descontoCentavos: number; descontoMotivo: string | null; observacoes: string | null; enderecoEntrega: { logradouro: string; numero?: string; bairro: string; cidade: string; uf: string } | null }
const brl = (v: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v / 100)
const hojeLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` }

export function FormularioPedido({ produtos, taxaPadrao, inicial, id }: { produtos: Produto[]; taxaPadrao: number; inicial?: InicialPedido; id?: string }) {
  const router = useRouter()
  const [clientes, setClientes] = useState<Cliente[]>([]), [cliente, setCliente] = useState<Cliente | null>(inicial?.cliente ?? null), [buscaCliente, setBuscaCliente] = useState(inicial?.cliente.nome ?? "")
  const [novoNome, setNovoNome] = useState(""), [novoTelefone, setNovoTelefone] = useState(""), [novoProdutoBusca, setNovoProdutoBusca] = useState("")
  const [itens, setItens] = useState<Item[]>(inicial?.itens ?? []), [tipoEntrega, setTipoEntrega] = useState(inicial?.tipoEntrega ?? "RETIRADA"), [dataEntrega, setDataEntrega] = useState(inicial?.dataEntrega ?? hojeLocal()), [taxa, setTaxa] = useState(inicial?.taxaEntregaCentavos ?? taxaPadrao)
  const [descontoTipo, setDescontoTipo] = useState("VALOR"), [descontoValor, setDescontoValor] = useState(inicial?.descontoCentavos ?? 0), [descontoMotivo, setDescontoMotivo] = useState(inicial?.descontoMotivo ?? "")
  const [logradouro, setLogradouro] = useState(inicial?.enderecoEntrega?.logradouro ?? ""), [numero, setNumero] = useState(inicial?.enderecoEntrega?.numero ?? ""), [bairro, setBairro] = useState(inicial?.enderecoEntrega?.bairro ?? ""), [cidade, setCidade] = useState(inicial?.enderecoEntrega?.cidade ?? ""), [uf, setUf] = useState(inicial?.enderecoEntrega?.uf ?? "SP")
  const [confirmar, setConfirmar] = useState(false), [observacoes, setObservacoes] = useState(inicial?.observacoes ?? ""), [erro, setErro] = useState(""), [salvando, setSalvando] = useState(false)
  useEffect(() => { if (id) return; const timer = setTimeout(async () => { try { const r = await consultar<{ itens: Cliente[] }>(`/api/v1/clientes?limite=20${buscaCliente ? `&busca=${encodeURIComponent(buscaCliente)}` : ""}`); setClientes(r.itens) } catch { setErro("Não foi possível buscar clientes.") } }, 250); return () => clearTimeout(timer) }, [buscaCliente, id])
  const quantiaSubtotal = itens.reduce((s, i) => { const p = produtos.find((x) => x.id === i.produtoId); return s + (p?.precoVendaCentavos ?? 0) * i.quantidade }, 0)
  const descontoCentavos = Math.min(quantiaSubtotal, descontoTipo === "VALOR" ? descontoValor : Math.round(quantiaSubtotal * descontoValor / 100))
  const total = quantiaSubtotal - descontoCentavos + (tipoEntrega === "ENTREGA" ? taxa : 0)
  function adicionarProduto(id: string) { setItens((lista) => { const existente = lista.find((i) => i.produtoId === id); return existente ? lista.map((i) => i.produtoId === id ? { ...i, quantidade: i.quantidade + 1 } : i) : [...lista, { produtoId: id, quantidade: 1 }] }) }
  function ajustarQuantidade(id: string, quantidade: number) { setItens((lista) => quantidade < 1 ? lista.filter((i) => i.produtoId !== id) : lista.map((i) => i.produtoId === id ? { ...i, quantidade } : i)) }
  async function criarCliente() {
    setErro("")
    try { const c = await postar<Cliente>("/api/v1/clientes", { nome: novoNome, telefone: novoTelefone }); setCliente(c); setBuscaCliente(c.nome); setNovoNome(""); setNovoTelefone("") }
    catch (e) { if (e instanceof ErroApi && e.code === "TELEFONE_EM_USO") { const r = await consultar<{ itens: Cliente[] }>(`/api/v1/clientes?busca=${encodeURIComponent(novoTelefone)}`); if (r.itens[0]) { setCliente(r.itens[0]); setBuscaCliente(r.itens[0].nome); setErro("Telefone já cadastrado; selecionamos o cliente existente."); return } }; setErro(e instanceof Error ? e.message : "Não foi possível criar o cliente.") }
  }
  async function salvar() {
    setErro(""); setSalvando(true)
    const desconto = descontoValor > 0 ? { desconto: descontoTipo === "VALOR" ? { tipo: "VALOR", centavos: descontoValor } : { tipo: "PERCENTUAL", percent: descontoValor }, descontoMotivo } : {}
    try {
      if (!cliente) throw new Error("Selecione ou cadastre um cliente.")
      if (!itens.length) throw new Error("Adicione ao menos um produto.")
      const corpo = { itens, tipoEntrega, dataEntrega, taxaEntregaCentavos: tipoEntrega === "ENTREGA" ? taxa : 0, ...(tipoEntrega === "ENTREGA" ? { enderecoEntrega: { logradouro, numero: numero || undefined, bairro, cidade, uf } } : {}), ...desconto, observacoes }
      if (id) await atualizar(`/api/v1/pedidos/${id}`, corpo); else await postar("/api/v1/pedidos", { clienteId: cliente.id, ...corpo, confirmarAoCriar: confirmar })
      router.push(id ? `/pedidos/${id}` : "/pedidos"); router.refresh()
    } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar o pedido.") } finally { setSalvando(false) }
  }
  const disponiveis = produtos.filter((p) => p.ativo && p.nome.toLocaleLowerCase().includes(novoProdutoBusca.toLocaleLowerCase()))
  return <Layout contentWidth={1080} header={<LayoutHeader hasDivider><Heading level={1}>{id ? "Editar pedido" : "Novo pedido"}</Heading></LayoutHeader>} content={<LayoutContent role="main"><VStack gap={5}>
    {erro ? <Banner status="error" title="Revise os dados do pedido" description={erro} collapsible={false} /> : null}
    {!id ? <Banner status="info" title="Pedido manual" description="Regras de prazo, pedido mínimo, retirada, entrega e capacidade da vitrine não bloqueiam este cadastro. Confirme a disponibilidade antes de aceitar o pedido." collapsible={false} /> : null}
    <Card><VStack gap={3}><Heading level={2}>Cliente</Heading>{id ? <Text>Cliente: {cliente?.nome} · {cliente?.telefone}</Text> : <><TextInput label="Buscar cliente por nome ou telefone" value={buscaCliente} onChange={(v) => { setBuscaCliente(v); setCliente(null) }} placeholder="Nome ou telefone" type="search" />{cliente ? <Text>Selecionado: {cliente.nome} · {cliente.telefone}</Text> : clientes.length ? <List hasDividers>{clientes.map((c) => <ListItem key={c.id} label={c.nome} description={c.telefone} onClick={() => { setCliente(c); setBuscaCliente(c.nome) }} />)}</List> : buscaCliente.length > 1 ? <EmptyState title="Cliente não encontrado" description="Cadastre os dados abaixo para continuar." isCompact /> : null}<HStack gap={2} wrap="wrap"><TextInput label="Nome do novo cliente" value={novoNome} onChange={setNovoNome} /><TextInput label="Telefone com DDD" type="tel" value={novoTelefone} onChange={setNovoTelefone} /><Button label="Cadastrar cliente" variant="secondary" onClick={criarCliente} /></HStack></>}</VStack></Card>
    <Card><VStack gap={3}><Heading level={2}>Produtos</Heading><TextInput label="Buscar produto" value={novoProdutoBusca} onChange={setNovoProdutoBusca} type="search" placeholder="Filtrar produtos" />{disponiveis.length ? <List hasDividers>{disponiveis.map((p) => <ListItem key={p.id} label={p.nome} description={brl(p.precoVendaCentavos)} endContent={<Button label="Adicionar" size="sm" variant="secondary" onClick={() => adicionarProduto(p.id)} />} />)}</List> : <EmptyState title="Nenhum produto encontrado" description="Cadastre e ative produtos antes de criar pedidos." isCompact />}{itens.map((i) => { const p = produtos.find((x) => x.id === i.produtoId)!; return <HStack key={i.produtoId} gap={2} vAlign="center"><Text>{p.nome} · {brl(p.precoVendaCentavos)} cada</Text><NumberInput label={`Quantidade de ${p.nome}`} min={1} max={999} isIntegerOnly value={i.quantidade} onChange={(v) => ajustarQuantidade(i.produtoId, v)} /><Button label="Remover" variant="ghost" onClick={() => ajustarQuantidade(i.produtoId, 0)} /></HStack> })}</VStack></Card>
    <Card><VStack gap={3}><Heading level={2}>Entrega e desconto</Heading><HStack gap={3} wrap="wrap"><Selector label="Forma" value={tipoEntrega} onChange={(v) => setTipoEntrega(v ?? "RETIRADA")} options={[{ value: "RETIRADA", label: "Retirada" }, { value: "ENTREGA", label: "Entrega" }]} /><DateInput label="Data de entrega" value={dataEntrega as DataAstryx} onChange={(v) => v && setDataEntrega(v)} min={hojeLocal() as DataAstryx} presentation="adaptive-bottom-sheet" />{tipoEntrega === "ENTREGA" ? <CampoMoeda label="Taxa de entrega" value={taxa} onChange={setTaxa} /> : null}</HStack>{tipoEntrega === "ENTREGA" ? <HStack gap={3} wrap="wrap"><TextInput label="Logradouro" value={logradouro} onChange={setLogradouro} /><TextInput label="Número" value={numero} onChange={setNumero} /><TextInput label="Bairro" value={bairro} onChange={setBairro} /><TextInput label="Cidade" value={cidade} onChange={setCidade} /><TextInput label="UF" value={uf} onChange={setUf} /></HStack> : null}<HStack gap={3} wrap="wrap"><Selector label="Tipo de desconto" value={descontoTipo} onChange={(v) => setDescontoTipo(v ?? "VALOR")} options={[{ value: "VALOR", label: "Valor em reais" }, { value: "PERCENTUAL", label: "Percentual" }]} />{descontoTipo === "VALOR" ? <CampoMoeda label="Desconto" value={descontoValor} onChange={setDescontoValor} /> : <NumberInput label="Desconto (%)" min={0} max={100} value={descontoValor} onChange={setDescontoValor} />}{descontoValor > 0 ? <TextInput label="Motivo do desconto" value={descontoMotivo} onChange={setDescontoMotivo} /> : null}</HStack><TextArea label="Observações" value={observacoes} onChange={setObservacoes} maxLength={500} />{!id ? <CheckboxInput label="Criar já confirmado" value={confirmar} onChange={setConfirmar} description="Por padrão o pedido começa como pendente." /> : null}</VStack></Card>
    <Card><VStack gap={3}><Heading level={2}>Resumo do pedido</Heading>{itens.length ? <List hasDividers>{itens.map((i) => { const p = produtos.find((x) => x.id === i.produtoId)!; return <ListItem key={i.produtoId} label={`${i.quantidade} × ${p.nome}`} description={brl(i.quantidade * p.precoVendaCentavos)} /> })}</List> : <Text>Adicione produtos para ver o resumo.</Text>}<Text>Subtotal: {brl(quantiaSubtotal)}</Text><Text>Desconto: −{brl(descontoCentavos)}</Text>{tipoEntrega === "ENTREGA" ? <Text>Entrega: {brl(taxa)}</Text> : null}<Heading level={3}>Total: {brl(total)}</Heading></VStack></Card>
    <Button label={id ? "Salvar alterações" : "Criar pedido"} variant="primary" isLoading={salvando} onClick={salvar} />
  </VStack></LayoutContent>} />
}
