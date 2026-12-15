"use client"

import { useRouter } from "next/navigation"
import { CamposDoLote, type DadosDoLote } from "@/components/estoque/campos-do-lote"
import { useState } from "react"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Selector } from "@astryxdesign/core/Selector"
import { type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { PainelDeFormulario } from "@/components/comuns/painel-de-formulario"
import {
  MOTIVO_TEXTO_PADRAO,
  MOTIVOS_PADRAO_PERDA,
  ROTULO_MOTIVO_PERDA,
  type MotivoPadraoPerda,
} from "@/lib/domain/perda-estoque"
import { aplicarParcial, postar } from "@/lib/http/cliente"
import type { listarMovimentacoesDeInsumo } from "@/lib/services/estoque-insumos"
import { ListaDoEstoque } from "./lista-do-estoque"
import { CartaoDeLista } from "@/components/comuns/cartao-de-lista"
import { ConfirmacaoDestrutiva } from "@/components/comuns/confirmacao-destrutiva"
import {
  ehEtapaDoEstoque,
  etapaSeguinteDoEstoque,
  rotuloDaEtapa,
  rotuloDoContinuar,
  type EtapaDoEstoque,
} from "./etapas-do-estoque"
import type { ItemDeEstoque } from "./seletor-de-item-de-estoque"
import type { TipoEstoqueLista } from "./lista-de-saldos"
import {
  BadgeDoTipoDeMovimento,
  MetricasDoItemDeEstoque,
  rotulosDeMovimento,
  statusDoTipoDeMovimento,
} from "./metricas-do-item-de-estoque"

type Historico = Awaited<ReturnType<typeof listarMovimentacoesDeInsumo>>

const formatar = (qtde: string) => Number(qtde).toLocaleString("pt-BR", { maximumFractionDigits: 3 })
const normalizar = (qtde: string) => qtde.trim().replace(",", ".")
const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" })

/** Formulário de um item selecionado na lista: mínimo, movimentação e histórico. */
export function GerenciarItemDeEstoque({
  tipo,
  itemInicial,
  aoVoltar,
}: {
  tipo: TipoEstoqueLista
  itemInicial: ItemDeEstoque
  aoVoltar: () => void
}) {
  const produto = tipo === "PRODUTOS"
  const rota = produto ? "/api/v1/estoque/produtos" : "/api/v1/estoque/insumos"
  const movimentos = produto ? `${rota}/movimentacoes` : "/api/v1/estoque/movimentacoes"
  const chave = produto ? "produtoId" : "insumoId"
  const [selecionado, setSelecionado] = useState(itemInicial)
  const [abaAtiva, setAbaAtiva] = useState<EtapaDoEstoque>("identidade")
  const [revisao, setRevisao] = useState(0)
  const [confirmarMovimento, setConfirmarMovimento] = useState(false)
  const [tipoMovimento, setTipoMovimento] = useState("ENTRADA")
  const sensivel = ["PERDA", "AJUSTE", "SAIDA"].includes(tipoMovimento)
  const [quantidade, setQuantidade] = useState("")
  const entrada = tipoMovimento === "ENTRADA"
    || (tipoMovimento === "AJUSTE" && Number(normalizar(quantidade)) > Number(selecionado.saldo))
  const router = useRouter()
  const [lote, setLote] = useState<DadosDoLote>({})
  const [motivo, setMotivo] = useState("")
  const [motivoPadrao, setMotivoPadrao] = useState<MotivoPadraoPerda>("ERRO_PREPARO")
  const [minimo, setMinimo] = useState(itemInicial.minimo)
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

  function atualizarLinha(item: ItemDeEstoque, saldo: string, novoMinimo: string) {
    setSelecionado({
      ...item,
      saldo,
      minimo: novoMinimo,
      ...(produto ? { controlado: true } : {}),
      abaixoDoMinimo: Number(saldo) < Number(novoMinimo),
    })
  }

  async function salvarMinimo() {
    const resposta = await aplicarParcial<{ minimo: string }>(rota, {
      [chave]: selecionado.id,
      minimo: normalizar(minimo),
    })
    atualizarLinha(selecionado, selecionado.saldo, resposta.minimo)
    setMinimo(resposta.minimo)
    setAviso("Estoque mínimo atualizado.")
  }

  async function movimentar() {
    const perda = tipoMovimento === "PERDA"
    const resposta = await postar<{ saldoAtual: string }>(movimentos, {
      [chave]: selecionado.id,
      tipo: tipoMovimento,
      quantidade: normalizar(quantidade),
      motivo: perda ? (motivo.trim() || MOTIVO_TEXTO_PADRAO[motivoPadrao]) : motivo,
      ...(perda ? { motivoPadrao } : {}),
      ...(entrada ? lote : {}),
    })
    atualizarLinha(selecionado, resposta.saldoAtual, selecionado.minimo)
    setQuantidade("")
    setMotivo("")
    setLote({})
    setAviso("Movimentação registrada.")
    router.refresh()
    setRevisao((atual) => atual + 1)
  }

  const colunasHistorico: TableColumn<Historico["itens"][number]>[] = [
    { key: "createdAt", header: "Data", renderCell: (r) => dataHora.format(new Date(r.createdAt)) },
    { key: "tipo", header: "Tipo", renderCell: (r) => <BadgeDoTipoDeMovimento tipo={r.tipo} /> },
    { key: "quantidade", header: "Quantidade", renderCell: (r) => formatar(r.quantidade) },
    { key: "saldoAnterior", header: "Antes", renderCell: (r) => formatar(r.saldoAnterior) },
    { key: "saldoAtual", header: "Depois", renderCell: (r) => formatar(r.saldoAtual) },
    { key: "motivo", header: "Motivo" },
  ]

  const semControle = Boolean(produto && selecionado.controlado === false)
  const situacao = semControle
    ? "Sem controle"
    : selecionado.abaixoDoMinimo
      ? "Abaixo do mínimo"
      : "OK"
  const unidade = selecionado.unidadeBase.toLowerCase()

  const feedback = erro || aviso ? (
    <VStack gap={2}>
      {erro ? <Banner status="error" title={erro} collapsible={false} /> : null}
      {aviso ? <Banner status="success" title={aviso} collapsible={false} /> : null}
    </VStack>
  ) : null

  function continuar(etapa: EtapaDoEstoque) {
    const proxima = etapaSeguinteDoEstoque(etapa, false)
    return proxima ? (
      <Button
        label={rotuloDoContinuar(proxima)}
        variant="secondary"
        isDisabled={ocupado}
        onClick={() => setAbaAtiva(proxima)}
      />
    ) : null
  }

  const metricas = (
    <MetricasDoItemDeEstoque
      saldo={formatar(selecionado.saldo)}
      unidade={unidade}
      situacao={situacao}
      abaixo={selecionado.abaixoDoMinimo}
      semControle={semControle}
    />
  )

  return (
    <>
      <PainelDeFormulario
        titulo={selecionado.nome}
        acoes={<Button label="Voltar à lista" variant="secondary" onClick={aoVoltar} isDisabled={ocupado} />}
        erros={feedback}
        usarAbas
        abaAtiva={abaAtiva}
        aoMudarAba={(id) => {
          if (!ocupado && ehEtapaDoEstoque(id) && id !== "cliente") setAbaAtiva(id)
        }}
        rotuloDaIdentidade={rotuloDaEtapa("identidade")}
        identidade={
          <VStack gap={4}>
            {metricas}
            <Card padding={4} elevation="low">
              <VStack gap={3}>
                <Heading level={4}>Estoque mínimo</Heading>
                <Text type="supporting" color="secondary">
                  Aviso quando o saldo ficar abaixo deste valor.
                </Text>
                <HStack gap={3} wrap="wrap" vAlign="end">
                  <TextInput label="Estoque mínimo" value={minimo} onChange={setMinimo} />
                  <Button label="Salvar mínimo" isDisabled={ocupado} onClick={() => void executar(salvarMinimo)} />
                </HStack>
              </VStack>
            </Card>
            {continuar("identidade")}
          </VStack>
        }
        rotuloDoTrabalho={rotuloDaEtapa("trabalho")}
        trabalho={
          <VStack gap={4}>
            {metricas}
            <Card padding={4} elevation="low">
              <VStack gap={3}>
                <Heading level={4}>Registrar movimentação</Heading>
                <Text type="supporting" color="secondary">
                  Entrada, saída, ajuste ou perda alteram o saldo e ficam no histórico.
                </Text>
                <HStack gap={3} wrap="wrap" vAlign="end">
                  <Selector
                    label="Movimentação"
                    value={tipoMovimento}
                    onChange={(valor) => valor && setTipoMovimento(valor)}
                    options={Object.entries(rotulosDeMovimento)
                      .filter(([valor]) => valor !== "PRODUCAO")
                      .map(([value, label]) => ({ value, label }))}
                  />
                  <TextInput
                    label={tipoMovimento === "AJUSTE" ? "Novo saldo contado" : "Quantidade movimentada"}
                    value={quantidade}
                    onChange={setQuantidade}
                  />
                  {entrada
                    ? <CamposDoLote dados={lote} aoAlterar={(dados) => setLote((atual) => ({ ...atual, ...dados }))} ocupado={ocupado} />
                    : null}
                  {tipoMovimento === "PERDA" ? (
                    <Selector
                      label="Motivo da perda"
                      value={motivoPadrao}
                      onChange={(valor) => valor && setMotivoPadrao(valor as MotivoPadraoPerda)}
                      options={MOTIVOS_PADRAO_PERDA.map((m) => ({ value: m, label: ROTULO_MOTIVO_PERDA[m] }))}
                    />
                  ) : null}
                  <TextInput
                    label={tipoMovimento === "PERDA" ? "Detalhe (opcional)" : "Motivo"}
                    value={motivo}
                    onChange={setMotivo}
                  />
                  <Button
                    label="Registrar movimentação"
                    isDisabled={ocupado || !quantidade || (tipoMovimento !== "PERDA" && !motivo.trim())}
                    variant={sensivel ? "destructive" : "primary"}
                    onClick={() => (sensivel ? setConfirmarMovimento(true) : void executar(movimentar))}
                  />
                </HStack>
              </VStack>
            </Card>
            {continuar("trabalho")}
          </VStack>
        }
        rotuloDoResumo={rotuloDaEtapa("resumo")}
        resumo={
          <ListaDoEstoque
            key={selecionado.id}
            rota={`${movimentos}?${new URLSearchParams({ [chave]: selecionado.id })}`}
            revisao={revisao}
            colunas={colunasHistorico}
            rotulo="Páginas de movimentações"
            vazio="Nenhuma movimentação registrada."
            cartao={(r) => (
              <CartaoDeLista
                key={r.id}
                titulo={rotulosDeMovimento[r.tipo]}
                subtitulo={dataHora.format(new Date(r.createdAt))}
                descricao={r.motivo ?? undefined}
                valor={`${formatar(r.quantidade)} · saldo de ${formatar(r.saldoAnterior)} para ${formatar(r.saldoAtual)}`}
                status={statusDoTipoDeMovimento(r.tipo)}
              />
            )}
          />
        }
      />
      <ConfirmacaoDestrutiva
        aberta={confirmarMovimento}
        aoFechar={() => setConfirmarMovimento(false)}
        titulo={`Confirmar ${tipoMovimento.toLowerCase()}`}
        descricao="Esta movimentação altera o saldo do item e fica registrada no histórico. Para corrigir o saldo depois, registre outra movimentação."
        rotuloAcao="Confirmar movimentação"
        carregando={ocupado}
        aoConfirmar={async () => {
          await executar(movimentar)
          setConfirmarMovimento(false)
        }}
      />
    </>
  )
}
