"use client"

import type { ISODateString } from "@/lib/domain/datas"
import { ComprasRegistradas } from "./compras-registradas"
import { SeletorDeItemDeEstoque, type ItemDeEstoque } from "./seletor-de-item-de-estoque"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Selector } from "@astryxdesign/core/Selector"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { PainelDeFormulario } from "@/components/comuns/painel-de-formulario"
import { aplicarParcial, consultar, postar } from "@/lib/http/cliente"
import type { listarMovimentacoesDeInsumo } from "@/lib/services/estoque-insumos"

type TipoEstoque = "INSUMOS" | "PRODUTOS"
type Compras = { hoje: ISODateString; fornecedores: { id: string; nome: string }[]; insumos: ItemDeEstoque[] }
type Historico = Awaited<ReturnType<typeof listarMovimentacoesDeInsumo>>
const rotulos = { ENTRADA: "Entrada", SAIDA: "Saída", AJUSTE: "Ajuste", PERDA: "Perda", PRODUCAO: "Produção" } as const
const formatar = (qtde: string) => Number(qtde).toLocaleString("pt-BR", { maximumFractionDigits: 3 })
const normalizar = (qtde: string) => qtde.trim().replace(",", ".")
const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })

/** RF-801, RF-802, RF-804 e RF-805: estoque no padrão de formulário do painel do produtor. */
export function EstoqueDeInsumos({ compras }: { compras?: Compras }) {
  const [tipo, setTipo] = useState<TipoEstoque>("INSUMOS")
  return <PainelEstoque key={tipo} tipo={tipo} aoMudarTipo={setTipo} compras={tipo === "INSUMOS" ? compras : undefined} />
}

function PainelEstoque({ tipo, aoMudarTipo, compras }: {
  tipo: TipoEstoque
  aoMudarTipo: (tipo: TipoEstoque) => void
  compras?: Compras
}) {
  const produto = tipo === "PRODUTOS"
  const rota = produto ? "/api/v1/estoque/produtos" : "/api/v1/estoque/insumos"
  const movimentos = produto ? `${rota}/movimentacoes` : "/api/v1/estoque/movimentacoes"
  const chave = produto ? "produtoId" : "insumoId"
  const [selecionado, setSelecionado] = useState<ItemDeEstoque | null>(null)
  const [historico, setHistorico] = useState<Historico | null>(null)
  const [tipoMovimento, setTipoMovimento] = useState("ENTRADA")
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

  async function carregarHistorico(itemId: string, cursor?: string) {
    const query = new URLSearchParams({ [chave]: itemId })
    if (cursor) query.set("cursor", cursor)
    const novo = await consultar<Historico>(`${movimentos}?${query}`)
    setHistorico((atual) => cursor && atual ? { ...novo, itens: [...atual.itens, ...novo.itens] } : novo)
  }

  async function selecionar(item: ItemDeEstoque | null) {
    setSelecionado(item)
    setMinimo(item?.minimo ?? "")
    setQuantidade("")
    setMotivo("")
    setHistorico(null)
    setErro("")
    setAviso("")
    if (item) await executar(() => carregarHistorico(item.id))
  }

  function atualizarLinha(item: ItemDeEstoque, saldo: string, novoMinimo: string) {
    setSelecionado({
      ...item, saldo, minimo: novoMinimo,
      ...(produto ? { controlado: true } : {}),
      abaixoDoMinimo: Number(saldo) < Number(novoMinimo),
    })
  }

  async function salvarMinimo() {
    if (!selecionado) return
    const resposta = await aplicarParcial<{ minimo: string }>(rota, { [chave]: selecionado.id, minimo: normalizar(minimo) })
    atualizarLinha(selecionado, selecionado.saldo, resposta.minimo)
    setAviso("Estoque mínimo atualizado.")
  }

  async function movimentar() {
    if (!selecionado) return
    const resposta = await postar<{ saldoAtual: string }>(movimentos, {
      [chave]: selecionado.id, tipo: tipoMovimento, quantidade: normalizar(quantidade), motivo,
    })
    atualizarLinha(selecionado, resposta.saldoAtual, selecionado.minimo)
    setQuantidade("")
    setMotivo("")
    setAviso("Movimentação registrada.")
    await carregarHistorico(selecionado.id)
  }

  async function aoRegistrarCompra() {
    if (!selecionado) return
    const pagina = await consultar<{ itens: ItemDeEstoque[] }>(`${rota}?busca=${encodeURIComponent(selecionado.nome)}`)
    const atualizado = pagina.itens.find((item) => item.id === selecionado.id)
    if (!atualizado) return
    setSelecionado(atualizado)
    setMinimo(atualizado.minimo)
    await carregarHistorico(atualizado.id)
  }

  const colunasHistorico: TableColumn<Historico["itens"][number]>[] = [
    { key: "createdAt", header: "Data", renderCell: (r) => dataHora.format(new Date(r.createdAt)) },
    { key: "tipo", header: "Tipo", renderCell: (r) => rotulos[r.tipo] },
    { key: "quantidade", header: "Quantidade", renderCell: (r) => formatar(r.quantidade) },
    { key: "saldoAnterior", header: "Antes", renderCell: (r) => formatar(r.saldoAnterior) },
    { key: "saldoAtual", header: "Depois", renderCell: (r) => formatar(r.saldoAtual) },
    { key: "motivo", header: "Motivo" },
  ]
  const situacao = selecionado
    ? produto && selecionado.controlado === false ? "Sem controle" : selecionado.abaixoDoMinimo ? "Abaixo do mínimo" : "OK"
    : ""
  const feedback = erro || aviso ? <VStack gap={2}>
    {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
    {aviso ? <Banner status="success" title={aviso} collapsible={false} /> : null}
  </VStack> : null
  const acoes = (
    <SegmentedControl value={tipo} onChange={(valor) => aoMudarTipo(valor as TipoEstoque)} label="Tipo de estoque">
      <SegmentedControlItem value="INSUMOS" label="Insumos" />
      <SegmentedControlItem value="PRODUTOS" label="Produtos prontos" />
    </SegmentedControl>
  )

  return (
    <PainelDeFormulario
      titulo={produto ? "Estoque de produtos prontos" : "Estoque de insumos"}
      acoes={acoes}
      erros={feedback}
      usarAbas
      rotuloDaIdentidade="Item"
      identidade={
        <>
          <Heading level={2}>1. Item</Heading>
          <SeletorDeItemDeEstoque tipo={tipo} selecionado={selecionado} aoSelecionar={(item) => void selecionar(item)} />
          {selecionado ? (
            <VStack gap={3}>
              <Text>Saldo: {formatar(selecionado.saldo)} {selecionado.unidadeBase.toLowerCase()}</Text>
              <Text>Situação: {situacao}</Text>
              <HStack gap={3} wrap="wrap" vAlign="end">
                <TextInput label="Estoque mínimo" value={minimo} onChange={setMinimo} />
                <Button label="Salvar mínimo" isDisabled={ocupado} onClick={() => void executar(salvarMinimo)} />
              </HStack>
            </VStack>
          ) : (
            <Text color="secondary">Busque e selecione um item para ver o saldo e definir o mínimo.</Text>
          )}
        </>
      }
      rotuloDoTrabalho="Movimentação"
      trabalho={
        <>
          <Heading level={2}>2. Movimentação</Heading>
          {selecionado ? (
            <VStack gap={3}>
              <Text>{selecionado.nome} · saldo atual {formatar(selecionado.saldo)} {selecionado.unidadeBase.toLowerCase()}</Text>
              <HStack gap={3} wrap="wrap" vAlign="end">
                <Selector
                  label="Movimentação"
                  value={tipoMovimento}
                  onChange={(valor) => valor && setTipoMovimento(valor)}
                  options={Object.entries(rotulos).filter(([valor]) => valor !== "PRODUCAO").map(([value, label]) => ({ value, label }))}
                />
                <TextInput
                  label={tipoMovimento === "AJUSTE" ? "Novo saldo contado" : "Quantidade movimentada"}
                  value={quantidade}
                  onChange={setQuantidade}
                />
                <TextInput label="Motivo" value={motivo} onChange={setMotivo} />
                <Button
                  label="Registrar movimentação"
                  isDisabled={ocupado || !quantidade || !motivo.trim()}
                  onClick={() => void executar(movimentar)}
                />
              </HStack>
            </VStack>
          ) : (
            <Text color="secondary">Selecione um item na aba Item para registrar uma movimentação.</Text>
          )}
        </>
      }
      rotuloDoResumo="Histórico"
      resumo={
        <>
          <Heading level={2}>3. Histórico</Heading>
          {selecionado ? (
            <VStack gap={3}>
              {historico
                ? <Table columns={colunasHistorico} data={historico.itens} idKey="id" emptyState={false} />
                : <Text color="secondary">Carregando histórico...</Text>}
              {historico && !historico.itens.length ? <Text>Nenhuma movimentação registrada.</Text> : null}
              {historico?.proximoCursor ? (
                <Button
                  label="Carregar mais movimentações"
                  isDisabled={ocupado}
                  onClick={() => void executar(() => carregarHistorico(selecionado.id, historico.proximoCursor!))}
                />
              ) : null}
            </VStack>
          ) : (
            <Text color="secondary">Selecione um item para ver o histórico.</Text>
          )}
        </>
      }
      rotuloDoCliente="Compras registradas"
      cliente={compras ? <ComprasRegistradas {...compras} aoRegistrar={aoRegistrarCompra} /> : undefined}
    />
  )
}
