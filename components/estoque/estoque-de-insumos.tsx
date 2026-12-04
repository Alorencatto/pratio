"use client"

import { ComprasRegistradas } from "./compras-registradas"
import { SeletorDeItemDeEstoque, type ItemDeEstoque } from "./seletor-de-item-de-estoque"
import { useState, type ComponentProps } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Selector } from "@astryxdesign/core/Selector"
import { type TableColumn } from "@astryxdesign/core/Table"
import { Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { PainelDeFormulario } from "@/components/comuns/painel-de-formulario"
import { aplicarParcial, consultar, postar } from "@/lib/http/cliente"
import type { listarMovimentacoesDeInsumo } from "@/lib/services/estoque-insumos"

import { ListaDoEstoque } from "./lista-do-estoque"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import { ehEtapaDoEstoque, etapaSeguinteDoEstoque, rotuloDaEtapa, rotuloDoContinuar, type EtapaDoEstoque } from "./etapas-do-estoque"

type TipoEstoque = "INSUMOS" | "PRODUTOS"
type Compras = Omit<ComponentProps<typeof ComprasRegistradas>, "aoRegistrar" | "revisao">
type Historico = Awaited<ReturnType<typeof listarMovimentacoesDeInsumo>>
const rotulos = { ENTRADA: "Entrada", SAIDA: "Saída", AJUSTE: "Ajuste", PERDA: "Perda", PRODUCAO: "Produção" } as const
const formatar = (qtde: string) => Number(qtde).toLocaleString("pt-BR", { maximumFractionDigits: 3 })
const normalizar = (qtde: string) => qtde.trim().replace(",", ".")
const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })

/** RF-801, RF-802, RF-804 e RF-805: estoque no padrão de formulário do painel do produtor. */
export function EstoqueDeInsumos({ compras }: { compras?: Compras }) {
  const [tipo, setTipo] = useState<TipoEstoque>("INSUMOS")
  const [revisaoCompras, setRevisaoCompras] = useState(0)
  return <PainelEstoque key={tipo} tipo={tipo} aoMudarTipo={setTipo}
    compras={tipo === "INSUMOS" ? compras : undefined} revisaoCompras={revisaoCompras}
    invalidarCompras={() => setRevisaoCompras((atual) => atual + 1)} />
}

function PainelEstoque({ tipo, aoMudarTipo, compras, revisaoCompras, invalidarCompras }: {
  tipo: TipoEstoque
  aoMudarTipo: (tipo: TipoEstoque) => void
  compras?: Compras
  revisaoCompras: number
  invalidarCompras: () => void
}) {
  const produto = tipo === "PRODUTOS"
  const rota = produto ? "/api/v1/estoque/produtos" : "/api/v1/estoque/insumos"
  const movimentos = produto ? `${rota}/movimentacoes` : "/api/v1/estoque/movimentacoes"
  const chave = produto ? "produtoId" : "insumoId"
  const [selecionado, setSelecionado] = useState<ItemDeEstoque | null>(null)
  const [abaAtiva, setAbaAtiva] = useState<EtapaDoEstoque>("identidade")
  const [revisao, setRevisao] = useState(0)
  const [confirmarMovimento, setConfirmarMovimento] = useState(false)
  const [tipoMovimento, setTipoMovimento] = useState("ENTRADA")
  const sensivel = ["PERDA", "AJUSTE", "SAIDA"].includes(tipoMovimento)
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

  function selecionar(item: ItemDeEstoque | null) {
    if (ocupado) return
    setSelecionado(item)
    setMinimo(item?.minimo ?? "")
    setQuantidade("")
    setMotivo("")
    setErro("")
    setAviso("")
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
    setRevisao((atual) => atual + 1)
  }

  async function aoRegistrarCompra() {
    invalidarCompras()
    if (!selecionado) return
    const pagina = await consultar<{ itens: ItemDeEstoque[] }>(`${rota}?busca=${encodeURIComponent(selecionado.nome)}`)
    const atualizado = pagina.itens.find((item) => item.id === selecionado.id)
    if (!atualizado) return
    setSelecionado(atualizado)
    setMinimo(atualizado.minimo)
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

  function continuar(etapa: EtapaDoEstoque) {
    const proxima = etapaSeguinteDoEstoque(etapa, Boolean(compras))
    return proxima ? <Button label={rotuloDoContinuar(proxima)} variant="secondary"
      isDisabled={ocupado} onClick={() => setAbaAtiva(proxima)} /> : null
  }

  return (<>
    <PainelDeFormulario
      titulo={produto ? "Estoque de produtos prontos" : "Estoque de insumos"}
      acoes={acoes}
      erros={feedback}
      usarAbas
      abaAtiva={abaAtiva}
      aoMudarAba={(id) => {
        if (!ocupado && ehEtapaDoEstoque(id)) setAbaAtiva(id)
      }}
      rotuloDaIdentidade={rotuloDaEtapa("identidade")}
      identidade={
        <>
          <SeletorDeItemDeEstoque tipo={tipo} selecionado={selecionado} aoSelecionar={selecionar} />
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
          {continuar("identidade")}
        </>
      }
      rotuloDoTrabalho={rotuloDaEtapa("trabalho")}
      trabalho={
        <>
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
                  variant={sensivel ? "destructive" : "primary"}
                  onClick={() => sensivel ? setConfirmarMovimento(true) : void executar(movimentar)}
                />
              </HStack>
            </VStack>
          ) : (
            <Text color="secondary">Selecione um item na aba Item para registrar uma movimentação.</Text>
          )}
          {continuar("trabalho")}
        </>
      }
      rotuloDoResumo={rotuloDaEtapa("resumo")}
      resumo={
        <>
          {selecionado ? (
            <ListaDoEstoque key={selecionado.id}
              rota={`${movimentos}?${new URLSearchParams({ [chave]: selecionado.id })}`}
              revisao={revisao} colunas={colunasHistorico}
              rotulo="Páginas de movimentações" vazio="Nenhuma movimentação registrada."
              cartao={(r) => <CartaoDeLista key={r.id} titulo={rotulos[r.tipo]}
                subtitulo={dataHora.format(new Date(r.createdAt))} descricao={r.motivo ?? undefined}
                valor={`${formatar(r.quantidade)} · saldo de ${formatar(r.saldoAnterior)} para ${formatar(r.saldoAtual)}`} />}
            />
          ) : (
            <Text color="secondary">Selecione um item para ver o histórico.</Text>
          )}
          {continuar("resumo")}
        </>
      }
      rotuloDoCliente={rotuloDaEtapa("cliente")}
      cliente={compras ? <ComprasRegistradas {...compras} revisao={revisaoCompras} aoRegistrar={aoRegistrarCompra} /> : undefined}
    />
    <ConfirmacaoDestrutiva aberta={confirmarMovimento} aoFechar={() => setConfirmarMovimento(false)}
      titulo={`Confirmar ${tipoMovimento.toLowerCase()}`}
      descricao="Esta movimentação altera o saldo do item e fica registrada no histórico. Para corrigir o saldo depois, registre outra movimentação."
      rotuloAcao="Confirmar movimentação" carregando={ocupado}
      aoConfirmar={async () => {
        await executar(movimentar)
        setConfirmarMovimento(false)
      }} />
  </>)
}
