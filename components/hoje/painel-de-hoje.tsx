import { Button } from "@astryxdesign/core/Button"
import { Link } from "@astryxdesign/core/Link"
import { EmptyState } from "@astryxdesign/core/EmptyState"
import { HStack } from "@astryxdesign/core/HStack"
import { StackItem } from "@astryxdesign/core/Stack"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import type { ISODateString } from "@/lib/domain/datas"
import { dataAmigavel, ROTULO_STATUS_PEDIDO } from "@/lib/domain/rotulos"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import type { PainelDeHoje } from "@/lib/services/hoje"
import { AcaoGerarLista } from "@/components/producao/acao-gerar-lista"
import { AlertasDeInflacao } from "./alertas-de-inflacao"

import { SecaoFinanceira } from "./secao-financeira"
import { SecaoDeCompras, SecaoDeProducao } from "./secao-de-producao"
import { SecaoDeAcoes, SecaoDeEntregas } from "./secoes-de-pedidos"
import { SeletorDeData } from "./seletor-de-data"

const PAPEIS_QUE_CRIAM_PEDIDO: readonly PapelMembro[] = ["DONO", "GERENTE", "ATENDENTE"]
const ORDEM_DOS_STATUS: StatusPedido[] = ["PENDENTE", "CONFIRMADO", "EM_PRODUCAO", "PRONTO", "SAIU_PARA_ENTREGA", "ENTREGUE"]

function resumoDosPedidos(painel: PainelDeHoje): string {
  if (painel.totalDePedidos === 0) return "Nenhum pedido com entrega nesta data."
  const partes = ORDEM_DOS_STATUS.flatMap((status) => {
    const total = painel.porStatus[status]
    return total ? [`${total} ${ROTULO_STATUS_PEDIDO[status].toLocaleLowerCase("pt-BR")}`] : []
  })
  const rotulo = painel.totalDePedidos === 1 ? "pedido" : "pedidos"
  return partes.length ? `${painel.totalDePedidos} ${rotulo}: ${partes.join(", ")}.` : `${painel.totalDePedidos} ${rotulo}.`
}

/**
 * Painel "Hoje" (RF-501). Hierarquia no celular: produzir, comprar, exigem ação, entregas e pagamentos.
 * O servidor já entregou só o que o papel pode ver (D50); aqui nada é filtrado por esconder.
 */
export function PainelDeHojeTela({ painel, hoje }: { painel: PainelDeHoje; hoje: ISODateString }) {
  const { producao, financeiro } = painel
  const entregador = painel.papel === "ENTREGADOR"
  const vazio = painel.totalDePedidos === 0 && painel.exigemAcao.length === 0

  return (
    <VStack gap={5}>
      <HStack gap={3} vAlign="end" wrap="wrap">
        <StackItem size="fill">
          <VStack gap={1}>
            <Heading level={1}>{dataAmigavel(painel.data, hoje)}</Heading>
            <Text color="secondary">{entregador ? "Entregas do dia." : resumoDosPedidos(painel)}</Text>
          </VStack>
        </StackItem>
        <SeletorDeData data={painel.data} hoje={hoje} />
      </HStack>

      <HStack gap={2} wrap="wrap">
        {PAPEIS_QUE_CRIAM_PEDIDO.includes(painel.papel) ? (
          <Button label="Novo pedido" href="/pedidos/novo" variant="primary" size="lg" />
        ) : null}
        {producao ? <Button label="Ver produção" href={`/producao?de=${painel.data}`} variant="secondary" size="lg" /> : null}
        {producao ? (
          <AcaoGerarLista
            periodo={{ de: painel.data, ate: painel.data, incluirPendentes: false }}
            desabilitado={producao.produtos.length === 0}
          />
        ) : null}
        {financeiro ? <Button label="Compartilhar cardápio" href="/cardapios" variant="secondary" size="lg" /> : null}
        {painel.pendenciasNutricionais ? <Button label="Ficha da semana" href="/api/v1/nutricao/ficha-semana-pdf" variant="secondary" size="lg" /> : null}
        {producao ? <Button label="Etiquetas do cardápio" href="/cardapios" variant="secondary" size="lg" /> : null}
      </HStack>

      {vazio && !producao ? (
        <EmptyState
          title="Nada por aqui"
          description="Quando houver pedidos para esta data, eles aparecem nesta tela."
        />
      ) : null}
      {producao ? <SecaoDeProducao producao={producao} data={painel.data} /> : null}
      {producao ? <SecaoDeCompras producao={producao} /> : null}
      {painel.previsaoProducao?.length ? <VStack gap={3}><Heading level={2}>Próximos sete dias</Heading>{painel.previsaoProducao.map(({ data, producao: previsao }) => <Text key={data}>{dataAmigavel(data, hoje)} · {previsao.produtos.reduce((soma, item) => soma + item.quantidade, 0)} unidades para produzir · {previsao.totalDeInsumos} insumos para comprar</Text>)}</VStack> : null}
      {painel.alertasInflacao?.length ? <AlertasDeInflacao alertas={painel.alertasInflacao} /> : null}
      {entregador ? null : <SecaoDeAcoes pedidos={painel.exigemAcao} hoje={hoje} />}
      {vazio && !producao ? null : (
        <SecaoDeEntregas pedidos={painel.entregas} titulo={entregador ? "Entregas" : "Entregas e retiradas"} />
      )}
      {painel.pendenciasNutricionais?.length ? (
        <VStack gap={2}>
          <Heading level={2}>Nutrição pendente</Heading>
          {painel.pendenciasNutricionais.map((item) => (
            <Text key={item.produtoId}>
              <Link href={`/produtos/${item.produtoId}`}>{item.nome}</Link>
              {item.estado === "DESATUALIZADO" ? "desatualizado" : "incompleto"}
              {item.naSemana ? " · no cardápio da semana" : ""}
              {item.insumoId ? <> · falta em <Link href={`/insumos/${item.insumoId}`}>{item.insumoNome}</Link></> : null}
            </Text>
          ))}
        </VStack>
      ) : null}
      {financeiro ? <SecaoFinanceira financeiro={financeiro} /> : null}
    </VStack>
  )
}
