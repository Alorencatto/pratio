import { ClickableCard } from "@astryxdesign/core/ClickableCard"
import { Grid } from "@astryxdesign/core/Grid"
import { Heading, Text } from "@astryxdesign/core/Text"
import { VStack } from "@astryxdesign/core/VStack"

import { horarioAmigavel } from "@/lib/domain/hoje-resumo"
import { formatarReais } from "@/lib/domain/rotulos"
import type { PainelDeHoje } from "@/lib/services/hoje"

function CartaoNumero({
  rotulo,
  valor,
  apoio,
  href,
  nomeAcessivel,
}: {
  rotulo: string
  valor: string
  apoio?: string
  href: string
  nomeAcessivel: string
}) {
  return (
    <ClickableCard label={nomeAcessivel} href={href} padding={3} elevation="low">
      <VStack gap={1}>
        <Text size="sm" color="secondary">{rotulo}</Text>
        <Heading level={2}>{valor}</Heading>
        {apoio ? <Text size="sm" color="secondary">{apoio}</Text> : null}
      </VStack>
    </ClickableCard>
  )
}

/** Quatro cartões clicáveis do Hoje (RF-501). O financeiro só aparece quando o servidor entrega. */
export function CartoesDeHoje({ painel }: { painel: PainelDeHoje }) {
  const pendentes = painel.porStatus.PENDENTE ?? 0
  const unidades = painel.producao?.unidades ?? 0
  const entregas = painel.entregas.length
  const proximaJanela = horarioAmigavel(
    painel.entregas.find((pedido) => pedido.janelaInicio)?.janelaInicio,
  )
  const apoioPedidos =
    pendentes > 0
      ? pendentes === 1
        ? "1 aguarda confirmação"
        : `${pendentes} aguardam confirmação`
      : painel.totalDePedidos === 0
        ? "Nenhum pedido nesta data"
        : "Nenhum aguardando confirmação"
  const apoioEntregas = proximaJanela
    ? `Próxima às ${proximaJanela}`
    : entregas === 0
      ? "Nada combinado"
      : "Sem janela cadastrada"

  return (
    <Grid columns={{ minWidth: 150, max: 4 }} gap={2}>
      <CartaoNumero
        rotulo="Pedidos de hoje"
        valor={String(painel.totalDePedidos)}
        apoio={apoioPedidos}
        href={`/pedidos?de=${painel.data}&ate=${painel.data}`}
        nomeAcessivel={`Pedidos de hoje: ${painel.totalDePedidos}${pendentes ? `, ${pendentes} aguardam confirmação` : ""}`}
      />
      {painel.producao ? (
        <CartaoNumero
          rotulo="A produzir"
          valor={String(unidades)}
          apoio={unidades === 1 ? "1 unidade" : `${unidades} unidades`}
          href={`/producao?de=${painel.data}`}
          nomeAcessivel={`A produzir: ${unidades} ${unidades === 1 ? "unidade" : "unidades"}`}
        />
      ) : null}
      <CartaoNumero
        rotulo="A entregar"
        valor={String(entregas)}
        apoio={apoioEntregas}
        href="/entregas"
        nomeAcessivel={`A entregar: ${entregas} ${entregas === 1 ? "entrega ou retirada" : "entregas ou retiradas"}${proximaJanela ? `, próxima às ${proximaJanela}` : ""}`}
      />
      {painel.financeiro ? (
        <CartaoNumero
          rotulo="A receber hoje"
          valor={formatarReais(painel.financeiro.aReceberCentavos)}
          apoio={
            painel.financeiro.aReceberCentavos === 0
              ? "Nada pendente"
              : `${painel.financeiro.naoPagos + painel.financeiro.parciais} pedidos em aberto`
          }
          href="/financeiro"
          nomeAcessivel={`A receber hoje: ${formatarReais(painel.financeiro.aReceberCentavos)}`}
        />
      ) : null}
    </Grid>
  )
}
