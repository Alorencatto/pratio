"use client"

import type { ISODateString } from "@/lib/domain/datas"
import { ComprasRegistradas } from "./compras-registradas"
import { useState, type Dispatch, type SetStateAction } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent } from "@astryxdesign/core/Layout"
import { Selector } from "@astryxdesign/core/Selector"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { aplicarParcial, consultar, postar } from "@/lib/http/cliente"
import type { listarEstoqueDeInsumos, listarMovimentacoesDeInsumo } from "@/lib/services/estoque-insumos"

type Pagina = Awaited<ReturnType<typeof listarEstoqueDeInsumos>>
type Item = Pagina["itens"][number] & { controlado?: boolean }
type PaginaDeEstoque = Omit<Pagina, "itens"> & { itens: Item[] }
type Compras = { hoje: ISODateString; fornecedores: { id: string; nome: string }[] }
type Historico = Awaited<ReturnType<typeof listarMovimentacoesDeInsumo>>
const rotulos = { ENTRADA: "Entrada", SAIDA: "Saída", AJUSTE: "Ajuste", PERDA: "Perda", PRODUCAO: "Produção" }
const formatar = (qtde: string) => Number(qtde).toLocaleString("pt-BR", { maximumFractionDigits: 3 })
const normalizar = (qtde: string) => qtde.trim().replace(",", ".")
const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })

export function EstoqueDeInsumos({ inicial, produtos, compras }: { inicial: Pagina; produtos: PaginaDeEstoque; compras?: Compras }) {
  const [verProdutos, setVerProdutos] = useState(false)
  const [paginaInsumos, setPaginaInsumos] = useState<PaginaDeEstoque>(inicial)
  const [paginaProdutos, setPaginaProdutos] = useState(produtos)
  const [filtroInsumos, setFiltroInsumos] = useState("")
  const [filtroProdutos, setFiltroProdutos] = useState("")
  return <Layout height="fill" contentWidth={960} content={<LayoutContent role="main" padding={0}>
    <VStack padding={4} gap={4}>
      <HStack gap={2} wrap="wrap">
        <Button label="Insumos" variant={verProdutos ? "secondary" : "primary"} onClick={() => setVerProdutos(false)} />
        <Button label="Produtos prontos" variant={verProdutos ? "primary" : "secondary"} onClick={() => setVerProdutos(true)} />
      </HStack>
      {verProdutos ? <PainelEstoque key="produtos" pagina={paginaProdutos} setPagina={setPaginaProdutos} filtro={filtroProdutos} setFiltro={setFiltroProdutos} produto /> : <PainelEstoque key="insumos" pagina={paginaInsumos} setPagina={setPaginaInsumos} filtro={filtroInsumos} setFiltro={setFiltroInsumos} compras={compras} />}
    </VStack>
  </LayoutContent>} />
}

function PainelEstoque({ pagina, setPagina, filtro, setFiltro, produto = false, compras }: {
  pagina: PaginaDeEstoque
  setPagina: Dispatch<SetStateAction<PaginaDeEstoque>>
  filtro: string
  setFiltro: (valor: string) => void
  produto?: boolean
  compras?: Compras
}) {
  const rota = produto ? "/api/v1/estoque/produtos" : "/api/v1/estoque/insumos"
  const movimentos = produto ? `${rota}/movimentacoes` : "/api/v1/estoque/movimentacoes"
  const chave = produto ? "produtoId" : "insumoId"
  const [mostrarCompras, setMostrarCompras] = useState(false)
  const [busca, setBusca] = useState(filtro)
  const [selecao, setSelecao] = useState<Item | null>(null)
  const [historico, setHistorico] = useState<Historico | null>(null)
  const [tipo, setTipo] = useState("ENTRADA")
  const [quantidade, setQuantidade] = useState("")
  const [motivo, setMotivo] = useState("")
  const [minimo, setMinimo] = useState("")
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")

  async function executar(acao: () => Promise<void>) {
    setOcupado(true)
    setErro("")
    setAviso("")
    try { await acao() }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível concluir.") }
    finally { setOcupado(false) }
  }

  async function carregarPagina(texto: string, cursor?: string) {
    const query = new URLSearchParams({ busca: texto })
    if (cursor) query.set("cursor", cursor)
    const nova = await consultar<PaginaDeEstoque>(`${rota}?${query}`)
    setPagina(cursor ? { ...nova, itens: [...pagina.itens, ...nova.itens] } : nova)
    setFiltro(texto)
  }

  async function carregarHistorico(insumoId: string, cursor?: string) {
    const query = new URLSearchParams({ [chave]: insumoId })
    if (cursor) query.set("cursor", cursor)
    const novo = await consultar<Historico>(`${movimentos}?${query}`)
    setHistorico(cursor && historico ? { ...novo, itens: [...historico.itens, ...novo.itens] } : novo)
  }

  function selecionar(insumo: Item) {
    setSelecao(insumo)
    setMinimo(insumo.minimo)
    setQuantidade("")
    setMotivo("")
    setHistorico(null)
    return executar(() => carregarHistorico(insumo.id))
  }

  function atualizarLinha(insumo: Item, saldo: string, minimo: string) {
    const novo = { ...insumo, saldo, minimo, ...(produto ? { controlado: true } : {}), abaixoDoMinimo: Number(saldo) < Number(minimo) }
    setSelecao(novo)
    setPagina((atual) => ({ ...atual, itens: atual.itens.map((item) => item.id === novo.id ? novo : item) }))
  }

  async function movimentar(insumo: Item) {
    const resposta = await postar<{ saldoAtual: string }>(movimentos, {
      [chave]: insumo.id, tipo, quantidade: normalizar(quantidade), motivo,
    })
    atualizarLinha(insumo, resposta.saldoAtual, insumo.minimo)
    setQuantidade("")
    setMotivo("")
    setAviso("Movimentação registrada.")
    await carregarHistorico(insumo.id)
  }

  const colunas: TableColumn<Item>[] = [
    { key: "nome", header: produto ? "Produto" : "Insumo" },
    { key: "saldo", header: "Saldo", renderCell: (r) => `${formatar(r.saldo)} ${r.unidadeBase.toLowerCase()}` },
    { key: "minimo", header: "Mínimo", renderCell: (r) => formatar(r.minimo) },
    { key: "abaixoDoMinimo", header: "Situação", renderCell: (r) => r.controlado === false ? "Sem controle" : r.abaixoDoMinimo ? "Abaixo do mínimo" : "OK" },
    { key: "id", header: "Ações", renderCell: (r) => <Button label={`Gerenciar ${r.nome}`} variant="secondary" isDisabled={ocupado} onClick={() => selecionar(r)} /> },
  ]
  const colunasHistorico: TableColumn<Historico["itens"][number]>[] = [
    { key: "createdAt", header: "Data", renderCell: (r) => dataHora.format(new Date(r.createdAt)) },
    { key: "tipo", header: "Tipo", renderCell: (r) => rotulos[r.tipo] },
    { key: "quantidade", header: "Quantidade", renderCell: (r) => formatar(r.quantidade) },
    { key: "saldoAnterior", header: "Antes", renderCell: (r) => formatar(r.saldoAnterior) },
    { key: "saldoAtual", header: "Depois", renderCell: (r) => formatar(r.saldoAtual) },
    { key: "motivo", header: "Motivo" },
  ]

  return (
    <VStack gap={8}>
      <VStack gap={6} paddingBlockEnd={4}>
        <Heading level={1}>{produto ? "Estoque de produtos prontos" : "Estoque de insumos"}</Heading>
        {produto ? <Text>Registre uma movimentação ou salve o mínimo para ativar o controle do produto.</Text> : null}
        {compras ? <Button label={mostrarCompras ? "Ocultar compras" : "Compras registradas"} variant="secondary" onClick={() => setMostrarCompras(!mostrarCompras)} /> : null}
        <HStack gap={3} vAlign="end" wrap="wrap">
          <TextInput label={produto ? "Buscar produto" : "Buscar insumo"} value={busca} onChange={setBusca} />
          <Button label="Buscar" isDisabled={ocupado} onClick={() => executar(() => carregarPagina(busca))} />
        </HStack>
      </VStack>
      <VStack gap={4}>
        {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
        {aviso ? <Banner status="success" title={aviso} collapsible={false} /> : null}
        <Table columns={colunas} data={pagina.itens} idKey="id" emptyState={false} />
        {!pagina.itens.length ? <Text>{produto ? "Nenhum produto ativo encontrado." : "Nenhum insumo ativo encontrado."}</Text> : null}
        {pagina.proximoCursor ? <Button label={produto ? "Carregar mais produtos" : "Carregar mais insumos"} isDisabled={ocupado} onClick={() => executar(() => carregarPagina(filtro, pagina.proximoCursor!))} /> : null}
      </VStack>
      {compras && mostrarCompras ? <ComprasRegistradas {...compras} insumos={pagina.itens} aoRegistrar={async () => {
        setSelecao(null)
        await carregarPagina(filtro)
      }} /> : null}
      {selecao ? <VStack gap={4}>
        <Heading level={2}>{selecao.nome}</Heading>
        <Text>Saldo: {formatar(selecao.saldo)} {selecao.unidadeBase.toLowerCase()}</Text>
        <HStack gap={3} wrap="wrap" vAlign="end">
          <TextInput label="Estoque mínimo" value={minimo} onChange={setMinimo} />
          <Button label="Salvar mínimo" isDisabled={ocupado} onClick={() => executar(async () => {
            const resposta = await aplicarParcial<{ minimo: string }>(rota, { [chave]: selecao.id, minimo: normalizar(minimo) })
            atualizarLinha(selecao, selecao.saldo, resposta.minimo)
            setAviso("Estoque mínimo atualizado.")
          })} />
        </HStack>
        <HStack gap={3} wrap="wrap" vAlign="end">
          <Selector label="Movimentação" value={tipo} onChange={(v) => v && setTipo(v)} options={Object.entries(rotulos).filter(([valor]) => valor !== "PRODUCAO").map(([value, label]) => ({ value, label }))} />
          <TextInput label={tipo === "AJUSTE" ? "Novo saldo contado" : "Quantidade movimentada"} value={quantidade} onChange={setQuantidade} />
          <TextInput label="Motivo" value={motivo} onChange={setMotivo} />
          <Button label="Registrar movimentação" isDisabled={ocupado || !quantidade || !motivo.trim()} onClick={() => executar(() => movimentar(selecao))} />
        </HStack>
        <Heading level={3}>Histórico de movimentações</Heading>
        {historico ? <Table columns={colunasHistorico} data={historico.itens} idKey="id" emptyState={false} /> : null}
        {historico && !historico.itens.length ? <Text>Nenhuma movimentação registrada.</Text> : null}
        {historico?.proximoCursor ? <Button label="Carregar mais movimentações" isDisabled={ocupado} onClick={() => executar(() => carregarHistorico(selecao.id, historico.proximoCursor!))} /> : null}
      </VStack> : null}
    </VStack>
  )
}
