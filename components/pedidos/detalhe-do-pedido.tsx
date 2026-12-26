import { cobrancaDoPedido } from "@/lib/domain/sinal-do-pedido"
import { Banner } from "@astryxdesign/core/Banner"
import { Button } from "@astryxdesign/core/Button"
import { Card } from "@astryxdesign/core/Card"
import { HStack } from "@astryxdesign/core/HStack"
import { Layout, LayoutContent, LayoutHeader } from "@astryxdesign/core/Layout"
import { Link } from "@astryxdesign/core/Link"
import { List, ListItem } from "@astryxdesign/core/List"
import { Step, Stepper } from "@astryxdesign/core/Stepper"
import { StatusDot } from "@astryxdesign/core/StatusDot"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { AcoesDoPedido } from "@/components/pedidos/acoes-do-pedido"
import { AcoesIfood } from "@/components/pedidos/acoes-ifood"
import { Badge } from "@astryxdesign/core/Badge"
import { extrairEndereco, formatarEnderecoResumo, linkMapaEndereco } from "@/lib/domain/cliente"
import type { ISODateString } from "@/lib/domain/datas"
import { podeAcessarClientes } from "@/lib/domain/permissoes"
import {
  corDoStatus,
  dataAmigavel,
  formatarReais,
  ROTULO_METODO_PAGAMENTO,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_PEDIDO,
} from "@/lib/domain/rotulos"
import { proximosStatus, statusAnteriores } from "@/lib/domain/status-pedido"
import type { PapelMembro, StatusPedido } from "@/lib/generated/prisma/enums"
import type { obterPedido } from "@/lib/services/pedidos"

type Pedido = NonNullable<Awaited<ReturnType<typeof obterPedido>>>
const ETAPAS: StatusPedido[] = [
  "PENDENTE",
  "CONFIRMADO",
  "EM_PRODUCAO",
  "PRONTO",
  "SAIU_PARA_ENTREGA",
  "ENTREGUE",
]
const ROTULO_STATUS_LANCAMENTO: Record<string, string> = {
  CONFIRMADO: "Confirmado",
  ESTORNADO: "Estornado",
  PENDENTE: "Pendente",
}
const formatarDataHora = (d: Date | string) =>
  new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(d))

export function DetalheDoPedido({
  pedido,
  papel,
  hoje,
}: {
  pedido: Pedido
  papel: PapelMembro
  hoje: ISODateString
}) {
  const cobranca = cobrancaDoPedido(pedido.totalCentavos, pedido.sinalCentavos, pedido.pagamentos)
  const verCusto = papel === "DONO" || papel === "GERENTE"
  const podeEditar = ["DONO", "GERENTE", "ATENDENTE"].includes(papel)
  const ativos = proximosStatus(pedido.status, pedido.tipoEntrega, papel)
  const anteriores = statusAnteriores(pedido.status, pedido.tipoEntrega, papel)
  const etapa = ETAPAS.indexOf(pedido.status)

  const historico = (
    <>
      {pedido.pagamentos.length ? (
        <Card>
          <VStack gap={2}>
            <Heading level={2}>Pagamentos</Heading>
            <List hasDividers>
              {pedido.pagamentos.map((p) => (
                <ListItem
                  key={p.id}
                  label={`${ROTULO_METODO_PAGAMENTO[p.metodo]} · ${formatarReais(p.valorCentavos)}`}
                  description={`${ROTULO_STATUS_LANCAMENTO[p.status] ?? p.status} · ${p.pagoEm ? formatarDataHora(p.pagoEm) : formatarDataHora(p.createdAt)}`}
                />
              ))}
            </List>
          </VStack>
        </Card>
      ) : null}

      <Card>
        <VStack gap={2}>
          <Heading level={2}>Linha do tempo</Heading>
          <List hasDividers>
            {pedido.eventos.map((e) => (
              <ListItem
                key={e.id}
                label={e.statusNovo ? ROTULO_STATUS_PEDIDO[e.statusNovo] : e.tipo}
                description={`${formatarDataHora(e.createdAt)} · ${e.autorNome}${e.descricao ? ` · ${e.descricao}` : ""}`}
              />
            ))}
          </List>
        </VStack>
      </Card>
    </>
  )

  return (
    <Layout
      contentWidth={1200}
      header={
        <LayoutHeader hasDivider>
          <HStack gap={3} wrap="wrap" vAlign="center">
            <Heading level={1}>Pedido #{pedido.numero}</Heading>
            <StatusDot label={ROTULO_STATUS_PEDIDO[pedido.status]} variant={corDoStatus(pedido.status)} />
            {pedido.canal === "IFOOD" ? <Badge label="iFood" variant="orange" /> : null}
            {pedido.eventos.some((e) => e.tipo === "STATUS" && !e.statusAnterior && e.descricao?.includes("via MCP")) ? (
              <Badge label="Manual · via MCP" variant="neutral" />
            ) : null}
            {Array.isArray(pedido.itensExternosPendentes) && pedido.itensExternosPendentes.length > 0 ? (
              <Badge label="Custo incompleto" variant="warning" />
            ) : null}
            <Button label="Voltar aos pedidos" variant="secondary" size="lg" href="/pedidos" />
            {podeEditar && ["PENDENTE", "CONFIRMADO"].includes(pedido.status) ? (
              <Button label="Editar pedido" variant="secondary" size="lg" href={`/pedidos/${pedido.id}/editar`} />
            ) : null}
          </HStack>
        </LayoutHeader>
      }
      content={
        <LayoutContent role="main">
          <VStack gap={5}>
            {pedido.status === "CANCELADO" ? (
              <Banner
                status="warning"
                title="Pedido cancelado"
                description={pedido.canceladoMotivo ?? "O pedido foi cancelado."}
                collapsible={false}
              />
            ) : etapa >= 0 ? (
              <Stepper
                activeStep={etapa}
                label="Andamento do pedido"
                density="compact"
                horizontalOptions={{ minimumStepWidth: 90, collapsedVariant: "withLabelAndControls" }}
              >
                {ETAPAS.map((e, index) => (
                  <Step key={e} step={index} label={ROTULO_STATUS_PEDIDO[e]} />
                ))}
              </Stepper>
            ) : null}

            <Card>
              <VStack gap={2}>
                <Heading level={2}>Resumo</Heading>
                <Text>
                  Cliente:{" "}
                  {podeAcessarClientes(papel) ? (
                    <Link href={`/clientes/${pedido.cliente.id}`}>{pedido.cliente.nome}</Link>
                  ) : (
                    pedido.cliente.nome
                  )}
                  {"telefone" in pedido.cliente ? ` · ${pedido.cliente.telefone}` : ""}
                </Text>
                <Text>
                  Entrega: {dataAmigavel(pedido.dataEntrega as ISODateString, hoje)} ·{" "}
                  {pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"}
                </Text>
                {pedido.enderecoEntrega ? (() => {
                  const end = extrairEndereco(pedido.enderecoEntrega)
                  const resumo = formatarEnderecoResumo(end)
                  const mapa = linkMapaEndereco(end)
                  return (
                    <HStack gap={2} wrap="wrap" vAlign="center">
                      <Text>Endereço: {resumo || "Não informado"}</Text>
                      {mapa ? (
                        <Link href={mapa} target="_blank">
                          Abrir mapa
                        </Link>
                      ) : null}
                    </HStack>
                  )
                })() : null}
                <Text>Pagamento: {ROTULO_STATUS_PAGAMENTO[pedido.statusPagamento]}</Text>
                {pedido.canal === "IFOOD" && pedido.idExterno ? (
                  <Text type="supporting">ID iFood: {pedido.idExterno}</Text>
                ) : null}
                {pedido.nomeClienteExterno ? (
                  <Text type="supporting">Nome no canal: {pedido.nomeClienteExterno}</Text>
                ) : null}
                <Text>
                  Subtotal: {formatarReais(pedido.subtotalCentavos)} · Desconto:{" "}
                  {formatarReais(pedido.descontoCentavos)} · Taxa:{" "}
                  {formatarReais(pedido.taxaEntregaCentavos)}
                  {pedido.taxasCanalCentavos > 0
                    ? ` · Taxas do canal: ${formatarReais(pedido.taxasCanalCentavos)}`
                    : ""}
                </Text>
                <Heading level={3}>Total {formatarReais(pedido.totalCentavos)}</Heading>
                {pedido.sinalCentavos > 0 ? <Text>Sinal combinado ({pedido.sinalPercentual}%): {formatarReais(pedido.sinalCentavos)}{podeAcessarClientes(papel) ? ` · Sinal pendente: ${formatarReais(cobranca.sinalPendente)} · Saldo: ${formatarReais(cobranca.saldoCentavos)}` : ""}</Text> : null}
                {pedido.observacoes ? <Text>Observações: {pedido.observacoes}</Text> : null}
              </VStack>
            </Card>

            <Card>
              <VStack gap={2}>
                <Heading level={2}>Itens</Heading>
                <List hasDividers>
                  {pedido.itens.map((item) => (
                    <ListItem
                      key={item.id}
                      label={`${item.quantidade} × ${item.nomeSnapshot}`}
                      description={`${formatarReais(item.precoUnitarioCentavos)} cada · total ${formatarReais(item.totalCentavos)}${item.observacao ? ` · ${item.observacao}` : ""}`}
                    />
                  ))}
                </List>
              </VStack>
            </Card>

            {pedido.canal === "IFOOD" ? (
              <AcoesIfood
                pedidoId={pedido.id}
                status={pedido.status}
                tipoEntrega={pedido.tipoEntrega}
                criadoEm={pedido.createdAt}
              />
            ) : null}

            <AcoesDoPedido
              pedido={{
                id: pedido.id,
                numero: pedido.numero,
                status: pedido.status,
                statusPagamento: pedido.statusPagamento,
                tipoEntrega: pedido.tipoEntrega,
                totalCentavos: pedido.totalCentavos,
                subtotalCentavos: pedido.subtotalCentavos,
                taxaEntregaCentavos: pedido.taxaEntregaCentavos,
                descontoCentavos: pedido.descontoCentavos,
                custoTotalCentavos: pedido.custoTotalCentavos,
                margemCentavos: pedido.margemCentavos,
                pagamentos: pedido.pagamentos,
              }}
              proximos={ativos}
              anteriores={anteriores}
              podeEditar={podeEditar}
              podeEstornar={verCusto}
              depoisDasAcoes={historico}
            />
          </VStack>
        </LayoutContent>
      }
    />
  )
}
