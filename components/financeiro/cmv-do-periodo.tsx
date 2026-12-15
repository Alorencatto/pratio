"use client"

import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { Collapsible } from "@astryxdesign/core/Collapsible"
import { HStack } from "@astryxdesign/core/HStack"
import { List, ListItem } from "@astryxdesign/core/List"
import { Table, type TableColumn } from "@astryxdesign/core/Table"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"
import { useMediaQuery } from "@astryxdesign/core/hooks"
import { useState } from "react"

import { ROTULO_CAUSA } from "@/lib/domain/custo-realizado"
import { formatarNumero } from "@/lib/domain/formatacao"
import { formatarPercentual, formatarReais } from "@/lib/domain/rotulos"
import { LIMITE_PADRAO_LISTA } from "@/lib/ui/limites-de-lista"
import type { ResultadoCmv } from "@/lib/services/cmv"

type Linha = ResultadoCmv["porInsumo"][number] & Record<string, unknown>

const colunas: TableColumn<Linha>[] = [
  { key: "nome", header: "Insumo", renderCell: (l) => l.nome },
  { key: "unidadeBase", header: "Unidade", renderCell: (l) => l.unidadeBase.toLowerCase() },
  {
    key: "quantidadeTeorica",
    header: "Qtde teórica",
    renderCell: (l) => formatarNumero(l.quantidadeTeorica, { max: 3 }),
  },
  {
    key: "quantidadeReal",
    header: "Qtde real",
    renderCell: (l) => formatarNumero(l.quantidadeReal, { max: 3 }),
  },
  {
    key: "diferencaQuantidade",
    header: "Diferença",
    renderCell: (l) => formatarNumero(l.diferencaQuantidade, { max: 3 }),
  },
  {
    key: "diferencaCentavos",
    header: "Diferença R$",
    renderCell: (l) => formatarReais(l.diferencaCentavos),
  },
]

function textoOuTraco(valor: string | null | undefined): string {
  return valor ?? "—"
}

function moedaOuTraco(centavos: number | null | undefined): string {
  return centavos === null || centavos === undefined ? "—" : formatarReais(centavos)
}

export function CmvDoPeriodo({ cmv }: { cmv: ResultadoCmv }) {
  const celular = useMediaQuery("(max-width: 768px)", false)
  const [mostrarTodos, setMostrarTodos] = useState(false)
  const linhas = mostrarTodos ? cmv.porInsumo : cmv.porInsumo.slice(0, LIMITE_PADRAO_LISTA)
  const cards = [
    ["CMV teórico", formatarReais(cmv.teorico.centavos), textoOuTraco(cmv.teorico.percentualReceita)],
    [
      "CMV real",
      cmv.real ? formatarReais(cmv.real.centavos) : "—",
      cmv.real ? textoOuTraco(cmv.real.percentualReceita) : textoOuTraco(null),
    ],
    ["Desvio R$", moedaOuTraco(cmv.desvioCentavos), ""],
    ["Desvio %", textoOuTraco(cmv.desvioPercentualReceita), ""],
    [
      "CMV % teórico",
      textoOuTraco(cmv.teorico.percentualReceita),
      "",
    ],
  ] as const

  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Heading level={2}>CMV real × teórico</Heading>
        <Text color="secondary">
          Compara o custo direto das vendas com o que realmente saiu do estoque no período.
        </Text>
      </VStack>

      <HStack gap={2} wrap="wrap">
        {cards.map(([nome, valor, extra]) => (
          <Card key={nome}>
            <VStack gap={1}>
              <Text color="secondary">{nome}</Text>
              <Text weight="bold">{valor}</Text>
              {extra ? <Text color="secondary" size="sm">{extra}</Text> : null}
            </VStack>
          </Card>
        ))}
      </HStack>

      {cmv.motivoRealIndisponivel ? (
        <Banner title={cmv.motivoRealIndisponivel} status="info" collapsible={false} />
      ) : null}

      {cmv.avisos.map((aviso) => (
        <Banner key={aviso} title={aviso} status="warning" collapsible={false} />
      ))}

      <Text color="secondary" size="sm">
        {cmv.mensagemCompras}
        {cmv.comprasRecebidasCentavos > 0
          ? ` ${formatarReais(cmv.comprasRecebidasCentavos)}`
          : ""}
      </Text>

      {cmv.causas ? (
        <VStack gap={2}>
          <Heading level={3}>Causas do desvio</Heading>
          <Text color="secondary">Perdas registradas: {formatarReais(cmv.causas.perdasCentavos)}</Text>
          <Text color="secondary">
            Saídas manuais e ajustes: {formatarReais(cmv.causas.saidasEAjustesCentavos)}
          </Text>
          <Text color="secondary">
            Consumo de produção vs teórico:{" "}
            {formatarReais(cmv.causas.consumoProducaoVsTeoricoCentavos)}
          </Text>
          {cmv.causas.variacaoPrecoCompra.length > 0 ? (
            <Text color="secondary">
              Variação de preço de compra (informativo, não entra no desvio):{" "}
              {cmv.causas.variacaoPrecoCompra
                .slice(0, 3)
                .map((v) => `${v.nome} (+${formatarReais(Math.round(v.diferencaUnitariaCentavos))}/un)`)
                .join("; ")}
            </Text>
          ) : null}
        </VStack>
      ) : null}

      {cmv.custoRealizado && cmv.custoRealizado.porProduto.length > 0 ? (
        <VStack gap={2}>
          <Heading level={3}>Margem realizada por produto</Heading>
          <Text color="secondary">
            Custo pelo lote da compra (ou cadastro, sinalizado). Soma das ordens:{" "}
            {formatarReais(cmv.custoRealizado.somaOrdensCentavos)}
            {cmv.custoRealizado.fechaComTotal
              ? " · fecha com o total valorizado por lote (±1¢)"
              : cmv.custoRealizado.residualSemOrdemCentavos !== 0
                ? ` · residual sem ordem: ${formatarReais(cmv.custoRealizado.residualSemOrdemCentavos)}`
                : ""}
            {cmv.fechaComCmvReal
              ? " · consumo das ordens (c_i do CMV) fecha com o CMV real (±1¢)"
              : ""}
          </Text>
          <List density="compact" hasDividers>
            {cmv.custoRealizado.porProduto.slice(0, LIMITE_PADRAO_LISTA).map((p) => (
              <ListItem
                key={p.produtoId}
                label={p.nome}
                description={[
                  `Planejada ${formatarPercentual(p.margemPlanejadaPercent)} · realizada ${formatarPercentual(p.margemRealizadaPercent)}`,
                  p.causas.length ? p.causas.map((c) => ROTULO_CAUSA[c]).join(", ") : null,
                  p.usouCustoCadastro ? "Sem compra (cadastro)" : null,
                ].filter(Boolean).join(" · ")}
                endContent={
                  <Text weight="semibold">{formatarReais(p.custoRealizadoCentavos)}</Text>
                }
              />
            ))}
          </List>
        </VStack>
      ) : null}

      {cmv.perdas && cmv.perdas.totalCentavos > 0 ? (
        <VStack gap={2}>
          <Heading level={3}>Perdas do período</Heading>
          <Text color="secondary">
            Total perdido: {formatarReais(cmv.perdas.totalCentavos)}
            {cmv.perdas.percentualSobreCompras
              ? ` · ${cmv.perdas.percentualSobreCompras} das compras recebidas`
              : ""}
          </Text>
          {cmv.perdas.porMotivo.map((m) => (
            <Text key={m.motivo} color="secondary">
              {m.rotulo}: {formatarReais(m.centavos)}
            </Text>
          ))}
          {cmv.perdas.porItem.length > 0 ? (
            <List density="compact" hasDividers>
              {cmv.perdas.porItem.slice(0, LIMITE_PADRAO_LISTA).map((item) => (
                <ListItem
                  key={item.insumoId}
                  label={item.nome}
                  description={`${formatarNumero(item.quantidade, { max: 3 })}`}
                  endContent={<Text weight="semibold">{formatarReais(item.centavos)}</Text>}
                />
              ))}
            </List>
          ) : null}
        </VStack>
      ) : null}

      {linhas.length > 0 ? (
        <VStack gap={3}>
          <Heading level={3}>Por insumo</Heading>
          {celular ? (
            <List density="spacious" hasDividers>
              {linhas.map((l) => (
                <ListItem
                  key={l.insumoId}
                  label={l.nome}
                  description={`${formatarNumero(l.quantidadeTeorica, { max: 3 })} → ${formatarNumero(l.quantidadeReal, { max: 3 })} ${l.unidadeBase.toLowerCase()} · dif. ${formatarNumero(l.diferencaQuantidade, { max: 3 })}`}
                  endContent={<Text weight="semibold">{formatarReais(l.diferencaCentavos)}</Text>}
                />
              ))}
            </List>
          ) : (
            <Table data={linhas as Linha[]} columns={colunas} idKey="insumoId" density="balanced" />
          )}
          {cmv.porInsumo.length > LIMITE_PADRAO_LISTA ? (
            <Button
              label={mostrarTodos ? "Ver menos" : "Ver todos"}
              variant="secondary"
              onClick={() => setMostrarTodos((v) => !v)}
            />
          ) : null}
        </VStack>
      ) : null}

      <Collapsible
        defaultIsOpen={false}
        trigger={<Text weight="semibold">Como cada número foi calculado</Text>}
      >
        <VStack gap={2}>
          <Text color="secondary">
            CMV teórico = soma do custo direto dos pedidos do período (mesmo valor do fechamento),
            pela data de entrega, sem pendentes nem cancelados.
          </Text>
          <Text color="secondary">
            CMV real = quantidade que saiu do estoque de insumos (produção, perda, saída e ajuste
            negativo), valorada pelo mesmo custo unitário implícito no teórico — assim o desvio
            reflete quantidade, não preço de compra.
          </Text>
          <Text color="secondary">
            Desvio R$ = CMV real − CMV teórico. Desvio % e CMV % usam a receita base (total do
            pedido menos taxa de entrega). Compras recebidas aparecem só como informação
            complementar.
          </Text>
        </VStack>
      </Collapsible>
    </VStack>
  )
}
