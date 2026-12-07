import { extrairEndereco, formatarEnderecoResumo } from "./cliente"
import type { ISODateString } from "./datas"
import { formatarReais } from "./rotulos"

interface PedidoParaEtiqueta {
  cliente: { nome: string }
  tipoEntrega: "RETIRADA" | "ENTREGA"
  dataEntrega: ISODateString
  janelaInicio: string | null
  janelaFim: string | null
  enderecoEntrega: unknown
  itens: { quantidade: number; nomeSnapshot: string; observacao: string | null }[]
  observacoes: string | null
  totalCentavos: number
  pagamentos: { valorCentavos: number }[]
}

export function conteudoDaEtiquetaDoPedido(pedido: PedidoParaEtiqueta, mostrarPagamento: boolean) {
  const modalidade = pedido.tipoEntrega === "ENTREGA" ? "Entrega" : "Retirada"
  const data = pedido.dataEntrega.split("-").reverse().join("/")
  const janela = [pedido.janelaInicio, pedido.janelaFim].filter(Boolean).join(" às ")
  const endereco = pedido.tipoEntrega === "ENTREGA"
    ? formatarEnderecoResumo(extrairEndereco(pedido.enderecoEntrega))
    : null
  const saldo = pedido.totalCentavos - pedido.pagamentos.reduce((total, pg) => total + pg.valorCentavos, 0)

  return [
    pedido.cliente.nome,
    [modalidade, data, janela].filter(Boolean).join(" · "),
    endereco,
    mostrarPagamento ? (saldo > 0 ? `Cobrar ${formatarReais(saldo)}` : "Pago") : null,
    ...pedido.itens.map((item) => `${item.quantidade} × ${item.nomeSnapshot}${item.observacao ? ` — ${item.observacao}` : ""}`),
    pedido.observacoes && `Observações: ${pedido.observacoes}`,
  ].filter((linha): linha is string => Boolean(linha))
}

export function paginarEtiquetaDoPedido(linhas: string[], quebrar: (texto: string) => string[], limite: number) {
  const quebradas = linhas.flatMap(quebrar)
  const paginas: string[][] = []
  for (let inicio = 0; inicio < quebradas.length; inicio += limite) {
    paginas.push(quebradas.slice(inicio, inicio + limite))
  }
  return paginas
}
