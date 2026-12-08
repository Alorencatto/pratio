import { saldoDoPedido } from "@/lib/domain/pagamento"
import {
  formatarReais,
  ROTULO_METODO_PAGAMENTO,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_PEDIDO,
} from "@/lib/domain/rotulos"
import type { MetodoPagamento, StatusPagamento, StatusPagamentoPedido, StatusPedido } from "@/lib/generated/prisma/enums"
import type { PainelDeHoje } from "@/lib/services/hoje"

function dataBr(iso: string): string {
  const [a, m, d] = iso.split("-")
  return `${d}/${m}/${a}`
}

export function textoDoPainelDeHoje(painel: PainelDeHoje, nome: string): string {
  const partes = [`Olá, ${nome}. Resumo de ${dataBr(painel.data)}:`]
  partes.push(`${painel.totalDePedidos} pedido${painel.totalDePedidos === 1 ? "" : "s"}`)
  if (painel.financeiro) {
    const totalDia = painel.financeiro.recebidoCentavos + painel.financeiro.aReceberCentavos
    partes.push(`total do dia ${formatarReais(totalDia)}`)
  }
  if (painel.entregas.length) {
    partes.push(`${painel.entregas.length} entrega${painel.entregas.length === 1 ? "" : "s"}`)
  }
  if (painel.producao?.unidades) {
    partes.push(`${painel.producao.unidades} unidade${painel.producao.unidades === 1 ? "" : "s"} a produzir`)
  }
  if (painel.alertasInflacao?.length) {
    const primeiro = painel.alertasInflacao[0]?.dados.insumos[0]
    if (primeiro) partes.push(`⚠️ ${primeiro.nome} subiu ${primeiro.percentual.toFixed(0)}%`)
  }
  if (painel.exigemAcao.length) {
    partes.push(`${painel.exigemAcao.length} item${painel.exigemAcao.length === 1 ? "" : "s"} pedem atenção`)
  }
  return partes.join(". ") + "."
}

export function textoDePedidos(total: number, de?: string, ate?: string): string {
  const periodo = de && ate && de !== ate
    ? `de ${dataBr(de)} a ${dataBr(ate)}`
    : de
      ? `em ${dataBr(de)}`
      : null
  if (!total) return periodo ? `Nenhum pedido ${periodo}.` : "Nenhum pedido encontrado."
  return periodo
    ? `${total} pedido${total === 1 ? "" : "s"} ${periodo}.`
    : `${total} pedido${total === 1 ? "" : "s"} encontrados.`
}

export function textoDePedidoDetalhe(
  pedido: {
    numero: number
    status: StatusPedido
    tipoEntrega: "RETIRADA" | "ENTREGA"
    dataEntrega: string
    cliente: { nome: string }
    totalCentavos: number
    statusPagamento: StatusPagamentoPedido
    pagamentos: { valorCentavos: number; status: StatusPagamento; metodo: MetodoPagamento }[]
    itens: { nomeSnapshot: string; quantidade: number }[]
    janelaInicio?: string | null
    janelaFim?: string | null
  },
  mostrarPagamento: boolean,
): string {
  const linhas = [
    `Pedido ${pedido.numero} · ${pedido.cliente.nome}`,
    `${ROTULO_STATUS_PEDIDO[pedido.status]} · ${pedido.tipoEntrega === "ENTREGA" ? "entrega" : "retirada"} · ${dataBr(pedido.dataEntrega)}`,
  ]
  if (pedido.janelaInicio && pedido.janelaFim) {
    linhas.push(`Janela ${pedido.janelaInicio}–${pedido.janelaFim}`)
  }
  if (mostrarPagamento) {
    const saldo = saldoDoPedido(pedido.totalCentavos, pedido.pagamentos)
    linhas.push(
      `Total ${formatarReais(pedido.totalCentavos)} · ${ROTULO_STATUS_PAGAMENTO[pedido.statusPagamento]}`
      + (saldo > 0 ? ` · saldo ${formatarReais(saldo)}` : ""),
    )
    for (const pagamento of pedido.pagamentos.filter((p) => p.status === "CONFIRMADO")) {
      linhas.push(`Pago ${formatarReais(pagamento.valorCentavos)} (${ROTULO_METODO_PAGAMENTO[pagamento.metodo]})`)
    }
  } else {
    linhas.push(`Total ${formatarReais(pedido.totalCentavos)}`)
  }
  if (pedido.itens.length) {
    linhas.push(pedido.itens.map((item) => `${item.quantidade}× ${item.nomeSnapshot}`).join("; "))
  }
  return linhas.join("\n")
}

export function textoDeEntregas(total: number, data: string): string {
  if (!total) return `Nenhuma entrega em ${dataBr(data)}.`
  return `${total} entrega${total === 1 ? "" : "s"} em ${dataBr(data)}.`
}

export function textoDeProducao(produtos: number, inicio: string, fim: string): string {
  const periodo = inicio === fim ? dataBr(inicio) : `${dataBr(inicio)} a ${dataBr(fim)}`
  if (!produtos) return `Nada a produzir em ${periodo}.`
  return `${produtos} produto${produtos === 1 ? "" : "s"} na produção de ${periodo}.`
}

export function textoDeEstoque(total: number, abaixo: boolean): string {
  if (!total) return abaixo ? "Nenhum insumo abaixo do mínimo." : "Nenhum insumo encontrado."
  return abaixo
    ? `${total} insumo${total === 1 ? "" : "s"} abaixo do mínimo.`
    : `${total} insumo${total === 1 ? "" : "s"} no estoque.`
}

export function textoDeAlertas(inflacao: number, estoque: number, margem: number): string {
  const partes: string[] = []
  if (inflacao) partes.push(`${inflacao} alerta${inflacao === 1 ? "" : "s"} de inflação`)
  if (estoque) partes.push(`${estoque} insumo${estoque === 1 ? "" : "s"} abaixo do mínimo`)
  if (margem) partes.push(`${margem} produto${margem === 1 ? "" : "s"} com margem baixa`)
  if (!partes.length) return "Sem alertas no momento."
  return partes.join("; ") + "."
}

export function textoDeMargens(produtos: number, inicio: string, fim: string): string {
  const periodo = inicio === fim ? dataBr(inicio) : `${dataBr(inicio)} a ${dataBr(fim)}`
  if (!produtos) return `Sem margens em ${periodo}.`
  return `Margens de ${produtos} produto${produtos === 1 ? "" : "s"} em ${periodo}.`
}

export function textoDoResumoDiario(entrada: {
  nomeUsuario: string
  nomeNegocio: string
  data: string
  pedidos: number
  faturamentoCentavos?: number
  entregas: number
  alertas: number
}): string {
  const partes = [`Bom dia, ${entrada.nomeUsuario}. ${entrada.nomeNegocio} em ${dataBr(entrada.data)}:`]
  partes.push(`${entrada.pedidos} pedido${entrada.pedidos === 1 ? "" : "s"}`)
  if (entrada.faturamentoCentavos !== undefined) {
    partes.push(formatarReais(entrada.faturamentoCentavos))
  }
  partes.push(`${entrada.entregas} entrega${entrada.entregas === 1 ? "" : "s"}`)
  if (entrada.alertas) partes.push(`⚠️ ${entrada.alertas} alerta${entrada.alertas === 1 ? "" : "s"}`)
  return partes.join(" · ") + "."
}
