"use client"

import { useState, type ComponentProps } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { Switch } from "@astryxdesign/core/Switch"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import type { ISODateString } from "@/lib/domain/datas"
import { formatarReais } from "@/lib/domain/rotulos"
import { consultar, postar } from "@/lib/http/cliente"
import type { listarComprasRegistradas, registrarCompra } from "@/lib/services/compras-registradas"
import type { listarEstoqueDeInsumos } from "@/lib/services/estoque-insumos"
import { DialogoDeImpacto } from "@/components/insumos/dialogo-de-impacto"
import { PaginacaoDeLista } from "@/components/comuns/paginacao-de-lista"

type Pagina = Awaited<ReturnType<typeof listarComprasRegistradas>>
type Compra = Pagina["itens"][number]
type Insumo = Awaited<ReturnType<typeof listarEstoqueDeInsumos>>["itens"][number]
type Resultado = Awaited<ReturnType<typeof registrarCompra>>
type Linha = { insumoId: string; nome: string; unidade: Insumo["unidadeBase"]; quantidade: string; valor: string; atualizaCusto: boolean }

function centavos(valor: string) {
  const entrada = valor.trim().replace(",", ".")
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(entrada)) return null
  const [inteiro, decimal = ""] = entrada.split(".")
  const total = Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"))
  return total > 0 ? total : null
}

export function ComprasRegistradas({ hoje, insumos, fornecedores, aoRegistrar }: {
  hoje: ISODateString
  insumos: Insumo[]
  fornecedores: { id: string; nome: string }[]
  aoRegistrar: () => Promise<void>
}) {
  const [data, setData] = useState(hoje as NonNullable<ComponentProps<typeof DateInput>["value"]>)
  const [fornecedor, setFornecedor] = useState("")
  const [observacoes, setObservacoes] = useState("")
  const [insumoId, setInsumoId] = useState("")
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [chave, setChave] = useState<string>()
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const [aviso, setAviso] = useState("")
  const [pagina, setPagina] = useState<Pagina | null>(null)
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [cursores, setCursores] = useState<Record<number, string | null>>({ 1: null })
  const [detalhe, setDetalhe] = useState<Compra | null>(null)
  const [impacto, setImpacto] = useState<Resultado | null>(null)
  const total = linhas.reduce((soma, item) => soma + (centavos(item.valor) ?? 0), 0)

  function alterarLinha(id: string, alteracao: Partial<Linha>) {
    setLinhas((atual) => atual.map((item) => item.insumoId === id ? { ...item, ...alteracao } : item))
  }
  function adicionar() {
    const insumo = insumos.find((item) => item.id === insumoId)
    if (!insumo || linhas.some((item) => item.insumoId === insumo.id) || linhas.length >= 50) return
    setLinhas([...linhas, { insumoId: insumo.id, nome: insumo.nome, unidade: insumo.unidadeBase, quantidade: "", valor: "", atualizaCusto: false }])
    setInsumoId("")
  }
  async function carregar(numero = 1) {
    const cursor = cursores[numero]
    const nova = await consultar<Pagina>(`/api/v1/compras${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`)
    setPagina(nova)
    setPaginaAtual(numero)
    if (nova.proximoCursor) setCursores((atual) => ({ ...atual, [numero + 1]: nova.proximoCursor }))
  }
  async function executar(acao: () => Promise<void>) {
    setOcupado(true)
    setErro("")
    try { await acao() }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível concluir.") }
    finally { setOcupado(false) }
  }
  async function salvar() {
    const itens = linhas.map((item) => ({
      insumoId: item.insumoId, unidadeBase: item.unidade, quantidade: item.quantidade.trim().replace(",", "."),
      precoTotalCentavos: centavos(item.valor), atualizaCusto: item.atualizaCusto,
    }))
    if (itens.some((item) => !item.precoTotalCentavos)) {
      setErro("Informe um valor total válido para cada item.")
      return
    }
    const id = chave ?? crypto.randomUUID()
    setChave(id)
    setAviso("")
    const resultado = await postar<Resultado>("/api/v1/compras", {
      id, data, fornecedorId: fornecedor || null, observacoes, itens,
    })
    setLinhas([])
    setChave(undefined)
    setObservacoes("")
    setAviso("Compra registrada e estoque atualizado.")
    setDetalhe(resultado.compra)
    if (resultado.produtosImpactados.length || resultado.alertas.length) setImpacto(resultado)
    setCursores({ 1: null })
    await Promise.all([aoRegistrar(), carregar(1)])
  }
  const colunas: TableColumn<Compra>[] = [
    { key: "data", header: "Data", renderCell: (r) => r.data.split("-").reverse().join("/") },
    { key: "fornecedor", header: "Fornecedor", renderCell: (r) => r.fornecedor?.nome ?? "—" },
    { key: "totalCentavos", header: "Total", renderCell: (r) => formatarReais(r.totalCentavos) },
    { key: "id", header: "Itens", renderCell: (r) => <Button label={`Ver ${r.itens.length} item(ns)`} variant="secondary" onClick={() => setDetalhe(r)} /> },
  ]

  return <VStack gap={4}>
    <Heading level={2}>Registrar compra</Heading>
    {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
    {aviso ? <Banner status="success" title={aviso} collapsible={false} /> : null}
    <HStack gap={3} wrap="wrap" vAlign="end">
      <DateInput label="Data da compra" value={data} onChange={(valor) => valor && setData(valor)} isDisabled={ocupado} />
      <Selector label="Fornecedor da compra" value={fornecedor} onChange={(valor) => setFornecedor(valor ?? "")} isDisabled={ocupado}
        options={[{ value: "", label: "Sem fornecedor" }, ...fornecedores.map((f) => ({ label: f.nome, value: f.id }))]} />
      <TextInput label="Observações da compra" value={observacoes} onChange={setObservacoes} isDisabled={ocupado} />
    </HStack>
    <Text>Selecione os insumos comprados e informe a quantidade total na unidade exibida.</Text>
    <HStack gap={3} wrap="wrap" vAlign="end">
      <Selector label="Insumo comprado" value={insumoId} onChange={(valor) => setInsumoId(valor ?? "")} isDisabled={ocupado}
        hasSearch
        searchPlaceholder="Buscar pelo nome"
        emptySearchText="Nenhum insumo ativo com esse nome."
        options={insumos.filter((r) => !linhas.some((item) => item.insumoId === r.id)).map((r) => ({ value: r.id, label: r.nome }))} />
      <Button label="Adicionar insumo à compra" isDisabled={ocupado || !insumoId || linhas.length >= 50} onClick={adicionar} />
    </HStack>
    {linhas.map((linha) => <VStack key={linha.insumoId} gap={2}>
      <Heading level={3}>{linha.nome}</Heading>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <TextInput label={`Quantidade de ${linha.nome} (${linha.unidade.toLowerCase()})`} value={linha.quantidade} isDisabled={ocupado} onChange={(quantidade) => alterarLinha(linha.insumoId, { quantidade })} />
        <TextInput label={`Total de ${linha.nome} (R$)`} value={linha.valor} isDisabled={ocupado} onChange={(valor) => alterarLinha(linha.insumoId, { valor })} />
        <Switch label={`Atualizar custo de ${linha.nome}`} value={linha.atualizaCusto} isDisabled={ocupado}
          description="Calcula o custo pelo valor pago nesta linha e mantém o tamanho da embalagem cadastrada."
          onChange={(atualizaCusto) => alterarLinha(linha.insumoId, { atualizaCusto })} />
        <Button label={`Remover ${linha.nome}`} variant="secondary" isDisabled={ocupado} onClick={() => setLinhas(linhas.filter((item) => item.insumoId !== linha.insumoId))} />
      </HStack>
    </VStack>)}
    <Text>Total da compra: {formatarReais(total)}</Text>
    <Button label="Confirmar compra" variant="primary" isLoading={ocupado} isDisabled={!linhas.length || ocupado} onClick={() => executar(salvar)} />
    <Heading level={2}>Compras registradas</Heading>
    {pagina ? <Table data={pagina.itens} columns={colunas} idKey="id" emptyState={false} /> : null}
    {pagina && !pagina.itens.length ? <Text>Nenhuma compra registrada.</Text> : null}
    {!pagina ? <Button label="Consultar histórico de compras" isDisabled={ocupado} onClick={() => executar(() => carregar(1))} /> : null}
    {pagina ? <PaginacaoDeLista paginaAtual={paginaAtual} temAnterior={paginaAtual > 1} temProxima={pagina.proximoCursor !== null} aoMudarPagina={(numero) => void executar(() => carregar(numero))} desabilitada={ocupado} rotulo="Páginas de compras" /> : null}
    {detalhe ? <VStack gap={2}>
      <Heading level={3}>Itens da compra de {detalhe.data.split("-").reverse().join("/")}</Heading>
      {detalhe.observacoes ? <Text>{detalhe.observacoes}</Text> : null}
      {detalhe.itens.map((item) => <Text key={item.insumoId}>
        {item.insumo.nome}: {Number(item.quantidade).toLocaleString("pt-BR")} {item.insumo.unidadeBase.toLowerCase()} · {formatarReais(item.precoTotalCentavos)}{item.atualizaCusto ? " · Atualizou o custo" : ""}
      </Text>)}
    </VStack> : null}
    {impacto ? <DialogoDeImpacto itens={impacto.produtosImpactados} alertas={impacto.alertas} onClose={() => setImpacto(null)} /> : null}
  </VStack>
}
