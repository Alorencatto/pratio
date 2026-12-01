import { saldoDoPedido } from "./pagamento"

export function percentualDeSinal(tipo: string, ajuste: number | null, padrao: number) {
  return tipo === "ENCOMENDA" ? ajuste ?? padrao : 0
}

export function calcularSinal(totalCentavos: number, percentual: number) {
  return Math.floor((totalCentavos * percentual + 50) / 100)
}

export function cobrancaDoPedido(totalCentavos: number, sinalCentavos: number, pagamentos: Parameters<typeof saldoDoPedido>[1]) {
  const saldoCentavos = saldoDoPedido(totalCentavos, pagamentos)
  const sinalPendente = saldoDoPedido(Math.min(sinalCentavos, totalCentavos), pagamentos)
  return { saldoCentavos, sinalPendente, valorCentavos: sinalPendente || saldoCentavos }
}
