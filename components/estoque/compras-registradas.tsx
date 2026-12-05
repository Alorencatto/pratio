"use client"

import { CamposDoLote, type DadosDoLote } from "@/components/estoque/campos-do-lote"
import { useEffect, useState, type ComponentProps } from "react"
import { AlertDialog } from "@astryxdesign/core/AlertDialog"
import { Grid } from "@astryxdesign/core/Grid"
import { Divider } from "@astryxdesign/core/Divider"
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
import { consultar, postar } from "@/lib/http/cliente"
import type { listarComprasRegistradas, receberCompra } from "@/lib/services/compras-registradas"
import type { listarEstoqueDeInsumos } from "@/lib/services/estoque-insumos"
import { DialogoDeImpacto } from "@/components/insumos/dialogo-de-impacto"
import { ListaDoEstoque } from "./lista-do-estoque"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"

import { ConferenciaDeCompra, STATUS_COMPRA } from "./conferencia-de-compra"

type Pagina = Awaited<ReturnType<typeof listarComprasRegistradas>>
type Compra = Pagina["itens"][number]
type Insumo = Awaited<ReturnType<typeof listarEstoqueDeInsumos>>["itens"][number]
type Resultado = Awaited<ReturnType<typeof receberCompra>>
type Linha = DadosDoLote & { insumoId: string; nome: string; unidade: Insumo["unidadeBase"]; quantidade: string; valor: string; atualizaCusto: boolean }

function centavos(valor: string) {
  const entrada = valor.trim().replace(",", ".")
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(entrada)) return null
  const [inteiro, decimal = ""] = entrada.split(".")
  const total = Number(inteiro) * 100 + Number(decimal.padEnd(2, "0"))
  return total > 0 ? total : null
}

export function ComprasRegistradas({ hoje, insumos, fornecedores, inicial, revisao, aoRegistrar, compraId, aoMudarCompra, aoImportarNota }: {
  hoje: ISODateString
  insumos: Insumo[]
  fornecedores: { id: string; nome: string }[]
  inicial: Pagina
  revisao: number
  compraId?: string
  aoMudarCompra: (id: string | null) => void
  aoImportarNota: () => void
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
  const [falhaAoAbrir, setFalhaAoAbrir] = useState<{ id: string; mensagem: string }>()
  const [tentativa, setTentativa] = useState(0)
  const novaCompra = compraId === "nova"
  const compraAberta = detalhe?.id === compraId ? detalhe : null

  useEffect(() => {
    if (!compraId || compraId === "nova") return
    let ativa = true
    consultar<Compra>(`/api/v1/compras/${encodeURIComponent(compraId)}`).then((compra) => {
      if (ativa) setDetalhe(compra)
    }).catch((e: unknown) => {
      if (ativa) setFalhaAoAbrir({ id: compraId, mensagem: e instanceof Error ? e.message : "Não foi possível abrir a compra." })
    })
    return () => { ativa = false }
  }, [compraId, tentativa])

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
  function abrirCompra(compra: Compra) {
    setAviso("")
    setDetalhe(compra)
    aoMudarCompra(compra.id)
  }

  async function salvar() {
    const itens = linhas.map((item) => ({
      insumoId: item.insumoId, unidadeBase: item.unidade, quantidade: item.quantidade.trim().replace(",", "."),
      precoTotalCentavos: centavos(item.valor), atualizaCusto: item.atualizaCusto, validade: item.validade, codigoLote: item.codigoLote,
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
    abrirCompra(resultado.compra)
    setAviso("Compra lançada. Confira o recebimento para dar entrada no estoque.")
    await aoRegistrar()
  }
  const colunas: TableColumn<Compra>[] = [
    { key: "data", header: "Data", renderCell: (r) => r.data.split("-").reverse().join("/") },
    { key: "fornecedor", header: "Fornecedor", renderCell: (r) => r.fornecedor?.nome ?? "—" },
    { key: "totalCentavos", header: "Total esperado", renderCell: (r) => formatarReais(r.totalCentavos) },
    { key: "status", header: "Situação", renderCell: (r) => STATUS_COMPRA[r.status] },
    { key: "id", header: "Ação", renderCell: (r) => <Button label={r.status === "LANCADA" ? "Conferir" : "Ver compra"} variant="secondary" onClick={() => abrirCompra(r)} /> },
  ]

  if (!compraId) return <VStack gap={4}>
    <HStack gap={3} wrap="wrap" hAlign="between" vAlign="center">
      <Heading level={2}>Compras registradas</Heading>
      <HStack gap={2} wrap="wrap">
        <Button label="Importar foto da nota" variant="secondary" onClick={aoImportarNota} />
        <Button label="Nova compra" variant="primary" onClick={() => { setErro(""); aoMudarCompra("nova") }} />
      </HStack>
    </HStack>
    <ListaDoEstoque rota="/api/v1/compras" inicial={inicial} revisao={revisao} colunas={colunas}
      rotulo="Páginas de compras" vazio="Nenhuma compra registrada."
      cartao={(r) => <CartaoDeLista key={r.id} titulo={r.data.split("-").reverse().join("/")}
        subtitulo={r.fornecedor?.nome ?? "Sem fornecedor"} valor={formatarReais(r.totalCentavos)}
        descricao={STATUS_COMPRA[r.status]} onClick={() => abrirCompra(r)} />} />
  </VStack>

  if (!novaCompra) return <VStack gap={4}>
    <HStack>
      <Button label="Voltar às compras" variant="secondary" onClick={() => aoMudarCompra(null)} />
    </HStack>
    {compraAberta ? <>
      {aviso ? <Banner status="success" title={aviso} collapsible={false} /> : null}
      <ConferenciaDeCompra key={compraAberta.id} compra={compraAberta} aoAtualizar={async (compra, resultado) => {
        setDetalhe(compra)
        setAviso(resultado ? "Recebimento registrado." : "Compra cancelada.")
        if (resultado && (resultado.produtosImpactados.length || resultado.alertas.length)) setImpacto(resultado)
        await aoRegistrar()
      }} />
    </> : falhaAoAbrir?.id === compraId ? (
      <Banner status="error" title={falhaAoAbrir.mensagem} collapsible={false}
        endContent={<Button label="Tentar de novo" onClick={() => { setFalhaAoAbrir(undefined); setTentativa((n) => n + 1) }} />} />
    ) : <Text color="secondary">Carregando compra…</Text>}
    {impacto ? <DialogoDeImpacto itens={impacto.produtosImpactados} alertas={impacto.alertas} onClose={() => setImpacto(null)} /> : null}
  </VStack>

  return <VStack gap={4}>
    {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
    <HStack gap={2} wrap="wrap" hAlign="between" vAlign="center">
      <Heading level={2}>Nova compra</Heading>
      <Button label="Voltar às compras" variant="secondary" isDisabled={ocupado} onClick={() => aoMudarCompra(null)} />
    </HStack>
    <Text color="secondary">Informe o que foi comprado. O estoque será atualizado após a conferência do recebimento.</Text>
    <Heading level={3}>Dados da compra</Heading>
    <Grid columns={{ minWidth: 260, max: 3 }} gap={3}>
      <DateInput label="Data da compra" value={data} onChange={(valor) => valor && setData(valor)} isDisabled={ocupado} />
      <AutocompleteDeReferencia label="Fornecedor da compra" value={fornecedor} onChange={(valor) => setFornecedor(valor ?? "")} isDisabled={ocupado}
        options={[{ value: "", label: "Sem fornecedor" }, ...fornecedores.map((f) => ({ label: f.nome, value: f.id }))]} />
      <TextInput label="Observações da compra" value={observacoes} onChange={setObservacoes} isDisabled={ocupado} />
    </Grid>
    <Divider />
    <Heading level={3}>Itens comprados</Heading>
    <HStack gap={3} wrap="wrap" vAlign="end">
      <AutocompleteDeReferencia label="Insumo comprado" value={insumoId} onChange={(valor) => setInsumoId(valor ?? "")} isDisabled={ocupado}
        emptySearchText="Nenhum insumo ativo com esse nome."
        options={insumos.filter((r) => !linhas.some((item) => item.insumoId === r.id)).map((r) => ({ value: r.id, label: r.nome }))} />
      <Button label="Adicionar insumo à compra" isDisabled={ocupado || !insumoId || linhas.length >= 50} onClick={adicionar} />
    </HStack>
    {linhas.map((linha) => <VStack key={linha.insumoId} gap={2}>
      <Divider />
      <Heading level={4}>{linha.nome}</Heading>
      <HStack gap={3} wrap="wrap" vAlign="end">
        <TextInput label={`Quantidade de ${linha.nome} (${linha.unidade.toLowerCase()})`} value={linha.quantidade} isDisabled={ocupado} onChange={(quantidade) => alterarLinha(linha.insumoId, { quantidade })} />
        <TextInput label={`Total de ${linha.nome} (R$)`} value={linha.valor} isDisabled={ocupado} onChange={(valor) => alterarLinha(linha.insumoId, { valor })} />
        <CamposDoLote dados={linha} item={linha.nome} ocupado={ocupado} aoAlterar={(dados) => alterarLinha(linha.insumoId, dados)} />
        <Switch label={`Atualizar custo de ${linha.nome}`} value={linha.atualizaCusto} isDisabled={ocupado}
          description="Calcula o custo pelo valor pago nesta linha e mantém o tamanho da embalagem cadastrada."
          onChange={(atualizaCusto) => alterarLinha(linha.insumoId, { atualizaCusto })} />
        <Button label={`Remover ${linha.nome}`} variant="secondary" isDisabled={ocupado} onClick={() => setLinhas(linhas.filter((item) => item.insumoId !== linha.insumoId))} />
      </HStack>
    </VStack>)}
    <Divider />
    <HStack gap={3} wrap="wrap" hAlign="between" vAlign="center">
      <Text weight="semibold">Total da compra · {formatarReais(total)}</Text>
      <Button label="Lançar compra" variant="primary" isDisabled={!linhas.length || ocupado} onClick={() => setConfirmar(true)} />
    </HStack>
    <AlertDialog isOpen={confirmar} onOpenChange={(aberta) => !ocupado && setConfirmar(aberta)}
      title="Registrar esta compra?"
      description="A compra ficará aguardando conferência do recebimento."
      actionLabel="Registrar compra" cancelLabel="Voltar" actionVariant="primary" isActionLoading={ocupado}
      onAction={async () => {
        await executar(salvar)
        setConfirmar(false)
      }} />
  </VStack>
}
