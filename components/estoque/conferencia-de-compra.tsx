"use client"

import { useState } from "react"
import { AlertDialog } from "@astryxdesign/core/AlertDialog"
import { Divider } from "@astryxdesign/core/Divider"
import { Grid } from "@astryxdesign/core/Grid"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { HStack } from "@astryxdesign/core/HStack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { TextInput } from "@astryxdesign/core/TextInput"
import { VStack } from "@astryxdesign/core/VStack"
import { formatarReais } from "@/lib/domain/rotulos"
import { postar } from "@/lib/http/cliente"
import { esquemaRecebimento } from "@/lib/schemas/compra"
import type { obterCompra, receberCompra } from "@/lib/services/compras-registradas"
import { CamposDoLote, type DadosDoLote } from "./campos-do-lote"
import { centavosDaNota } from "./revisao-da-nota"

type Compra = Awaited<ReturnType<typeof obterCompra>>
type Resultado = Awaited<ReturnType<typeof receberCompra>>
type Linha = DadosDoLote & { quantidade: string; valor: string; motivo: string }

export const STATUS_COMPRA: Record<Compra["status"], string> = {
  LANCADA: "Aguardando conferência",
  RECEBIDA: "Recebida",
  DIVERGENTE: "Recebida com divergência",
  CANCELADA: "Cancelada",
}

function quantidadeFormatada(quantidade: string, unidade: string) {
  return `${Number(quantidade).toLocaleString("pt-BR")} ${unidade.toLowerCase()}`
}

function parseValor(valor: string) {
  return /^0+(?:[.,]0{1,2})?$/.test(valor.trim()) ? 0 : centavosDaNota(valor)
}

export function ConferenciaDeCompra({ compra, aoAtualizar }: {
  compra: Compra
  aoAtualizar: (compra: Compra, resultado?: Resultado) => Promise<void>
}) {
  const [linhas, setLinhas] = useState<Record<string, Linha>>(() => Object.fromEntries(compra.itens.map((item) => [
    item.insumoId,
    { quantidade: "", valor: "", motivo: "", validade: item.validade ?? undefined, codigoLote: item.codigoLote ?? undefined },
  ])))
  const [acao, setAcao] = useState<"receber" | "cancelar" | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState("")
  const pendente = compra.status === "LANCADA"
  const valoresConferidos = Object.values(linhas).map((linha) => parseValor(linha.valor))
  const totalConferido = valoresConferidos.every((valor) => valor !== null)
    ? valoresConferidos.reduce<number>((total, valor) => total + (valor ?? 0), 0)
    : null
  const url = `/api/v1/compras/${compra.id}`

  function alterar(id: string, parcial: Partial<Linha>) {
    setLinhas((atual) => ({ ...atual, [id]: { ...atual[id], ...parcial } }))
  }

  function preencherEsperado() {
    setLinhas((atual) => Object.fromEntries(compra.itens.map((item) => [
      item.insumoId,
      { ...atual[item.insumoId], quantidade: item.quantidade, valor: new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false }).format(item.precoTotalCentavos / 100), motivo: "" },
    ])))
  }

  async function confirmar() {
    setOcupado(true)
    setErro("")
    try {
      if (acao === "cancelar") {
        await aoAtualizar(await postar<Compra>(`${url}/cancelamento`))
        return
      }
      const dados = esquemaRecebimento.safeParse({ itens: compra.itens.map(({ insumoId }) => {
        const linha = linhas[insumoId]
        return {
          insumoId, quantidadeRecebida: linha.quantidade.trim().replace(",", "."),
          precoRecebidoCentavos: parseValor(linha.valor), motivoDivergencia: linha.motivo,
          validade: linha.validade, codigoLote: linha.codigoLote,
        }
      }) })
      if (!dados.success) {
        setErro("Confira a quantidade, o valor total e os dados do lote de cada item. Para item faltante, informe quantidade e valor zero.")
        return
      }
      const resultado = await postar<Resultado>(`${url}/recebimento`, dados.data)
      await aoAtualizar(resultado.compra, resultado)
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir a conferência.")
    } finally {
      setOcupado(false)
      setAcao(null)
    }
  }

  return <VStack gap={4}>
    <VStack gap={1}>
      <Heading level={2}>{pendente ? "Conferir recebimento" : "Detalhes da compra"}</Heading>
      <Text>Compra de {compra.data.split("-").reverse().join("/")} · {compra.fornecedor?.nome ?? "Sem fornecedor"}</Text>
      <Text weight="semibold">{STATUS_COMPRA[compra.status]}</Text>
      {compra.observacoes && <Text type="supporting">Observações · {compra.observacoes}</Text>}
    </VStack>
    {erro && <Banner status="error" title={erro} collapsible={false} />}
    <HStack gap={2} wrap="wrap" hAlign="between" vAlign="center">
      <Heading level={3}>Itens da compra</Heading>
      {pendente && <Button label="Preencher com os valores esperados" variant="secondary" isDisabled={ocupado} onClick={preencherEsperado} />}
    </HStack>
    {pendente && <Text color="secondary">Compare com a entrega. Se um item faltou, informe quantidade e valor zero.</Text>}
    {compra.itens.map((item) => {
      const { nome } = item.insumo
      const { unidadeBase } = item
      const linha = linhas[item.insumoId]
      const valor = parseValor(linha.valor)
      const diverge = (linha.quantidade.trim() && Number(linha.quantidade.replace(",", ".")) !== Number(item.quantidade))
        || (valor !== null && valor !== item.precoTotalCentavos)
      return <VStack key={item.id} gap={2}>
        <Divider />
        <Heading level={4}>{nome}</Heading>
        <Text type="supporting">Esperado: {quantidadeFormatada(item.quantidade, unidadeBase)} · {formatarReais(item.precoTotalCentavos)}</Text>
        {pendente ? <>
          <Grid columns={{ minWidth: 215, max: 2 }} gap={3}>
            <TextInput label={`Quantidade recebida (${unidadeBase.toLowerCase()})`} inputMode="decimal" value={linha.quantidade} isDisabled={ocupado} onChange={(quantidade) => alterar(item.insumoId, { quantidade })} />
            <TextInput label="Valor total recebido (R$)" inputMode="decimal" value={linha.valor} isDisabled={ocupado} onChange={(valor) => alterar(item.insumoId, { valor })} />
          </Grid>
          {diverge ? <TextInput label={`Motivo da divergência de ${nome}`} value={linha.motivo} isRequired isDisabled={ocupado} onChange={(motivo) => alterar(item.insumoId, { motivo })} /> : null}
          {Number(linha.quantidade.replace(",", ".")) > 0 && <Grid columns={{ minWidth: 215, max: 2 }} gap={3}>
            <CamposDoLote dados={linha} item={nome} ocupado={ocupado} aoAlterar={(dados) => alterar(item.insumoId, dados)} />
          </Grid>}
        </> : item.quantidadeRecebida !== null && item.precoRecebidoCentavos !== null ? <>
          <Text>Recebido: {quantidadeFormatada(item.quantidadeRecebida, unidadeBase)} · {formatarReais(item.precoRecebidoCentavos)}</Text>
          {item.motivoDivergencia && <Text>Motivo: {item.motivoDivergencia}</Text>}
          {item.codigoLoteRecebido && <Text>Lote: {item.codigoLoteRecebido}</Text>}
          {item.validadeRecebida && <Text>Validade: {item.validadeRecebida.split("-").reverse().join("/")}</Text>}
        </> : null}
      </VStack>
    })}
    <Divider />
    <HStack gap={4} wrap="wrap" vAlign="center">
      <Text weight="semibold">Total esperado · {formatarReais(compra.totalCentavos)}</Text>
      {pendente && totalConferido !== null && <Text weight="semibold">Total conferido · {formatarReais(totalConferido)}</Text>}
      {compra.totalRecebidoCentavos !== null && <Text weight="semibold">Total recebido · {formatarReais(compra.totalRecebidoCentavos)}</Text>}
    </HStack>
    {pendente && <HStack gap={3} wrap="wrap" hAlign="between">
      <Button label="Confirmar recebimento" variant="primary" isDisabled={ocupado} onClick={() => setAcao("receber")} />
      <Button label="Cancelar compra" variant="ghost" isDisabled={ocupado} onClick={() => setAcao("cancelar")} />
    </HStack>}
    <AlertDialog isOpen={acao !== null} onOpenChange={(aberto) => { if (!aberto && !ocupado) setAcao(null) }}
      title={acao === "cancelar" ? "Cancelar esta compra?" : "Confirmar este recebimento?"}
      description={acao === "cancelar" ? "A compra será encerrada sem movimentar o estoque." : "As quantidades conferidas entram no estoque. Uma entrega posterior deve ser lançada em outra compra."}
      actionLabel={acao === "cancelar" ? "Cancelar compra" : "Confirmar recebimento"}
      cancelLabel="Voltar" actionVariant={acao === "cancelar" ? "destructive" : "primary"}
      isActionLoading={ocupado} onAction={confirmar} />
  </VStack>
}
