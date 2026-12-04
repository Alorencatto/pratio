"use client"

import { useState, type ComponentProps } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { HStack } from "@astryxdesign/core/HStack"
import { AutocompleteDeReferencia } from "@/components/comuns/autocomplete-de-referencia"
import { Switch } from "@astryxdesign/core/Switch"
import { type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import type { ISODateString } from "@/lib/domain/datas"
import { formatarReais } from "@/lib/domain/rotulos"
import { postar } from "@/lib/http/cliente"
import type { listarComprasRegistradas, registrarCompra } from "@/lib/services/compras-registradas"
import type { listarEstoqueDeInsumos } from "@/lib/services/estoque-insumos"
import { DialogoDeImpacto } from "@/components/insumos/dialogo-de-impacto"
import { ListaDoEstoque } from "./lista-do-estoque"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"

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

export function ComprasRegistradas({ hoje, insumos, fornecedores, inicial, revisao, aoRegistrar }: {
  hoje: ISODateString
  insumos: Insumo[]
  fornecedores: { id: string; nome: string }[]
  inicial: Pagina
  revisao: number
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
  const [confirmar, setConfirmar] = useState(false)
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
    await aoRegistrar()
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
      <AutocompleteDeReferencia label="Fornecedor da compra" value={fornecedor} onChange={(valor) => setFornecedor(valor ?? "")} isDisabled={ocupado}
        options={[{ value: "", label: "Sem fornecedor" }, ...fornecedores.map((f) => ({ label: f.nome, value: f.id }))]} />
      <TextInput label="Observações da compra" value={observacoes} onChange={setObservacoes} isDisabled={ocupado} />
    </HStack>
    <Text>Selecione os insumos comprados e informe a quantidade total na unidade exibida.</Text>
    <HStack gap={3} wrap="wrap" vAlign="end">
      <AutocompleteDeReferencia label="Insumo comprado" value={insumoId} onChange={(valor) => setInsumoId(valor ?? "")} isDisabled={ocupado}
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
    <Button label="Confirmar compra" variant="destructive" isDisabled={!linhas.length || ocupado} onClick={() => setConfirmar(true)} />
    <ConfirmacaoDestrutiva aberta={confirmar} aoFechar={() => setConfirmar(false)}
      titulo="Registrar esta compra?"
      descricao="O registro dá entrada nos saldos e recalcula os custos dos insumos marcados. A compra registrada não pode ser desfeita por esta tela."
      rotuloAcao="Registrar compra" carregando={ocupado}
      aoConfirmar={async () => {
        await executar(salvar)
        setConfirmar(false)
      }} />
    <Heading level={2}>Compras registradas</Heading>
    <ListaDoEstoque rota="/api/v1/compras" inicial={inicial} revisao={revisao} colunas={colunas}
      rotulo="Páginas de compras" vazio="Nenhuma compra registrada."
      cartao={(r) => <CartaoDeLista key={r.id} titulo={r.data.split("-").reverse().join("/")}
        subtitulo={r.fornecedor?.nome ?? "Sem fornecedor"} valor={formatarReais(r.totalCentavos)}
        descricao={`Ver ${r.itens.length} item(ns)`} onClick={() => setDetalhe(r)} />} />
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
