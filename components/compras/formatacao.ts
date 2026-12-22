export function formatarPrecoDeExibicao(preco: { valor: number; rotulo: string } | null | undefined): string {
  if (!preco) return "—"
  return `${preco.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} / ${preco.rotulo}`
}

export function formatarDataCurta(iso: string | null | undefined): string {
  if (!iso) return "—"
  return new Date(iso).toLocaleDateString("pt-BR")
}

export function formatarPercentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return "—"
  const sinal = valor > 0 ? "+" : ""
  return `${sinal}${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`
}

export function formatarPrecoEmReais(centavos: number): string {
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
}

export function rotuloSituacaoLigacao(status: string): string {
  if (status === "CONFIRMADO") return "Confirmada"
  if (status === "NAO_VENDIDO") return "Não vendido aqui"
  return "Pendente"
}
