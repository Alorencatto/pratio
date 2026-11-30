export type ModoArredondamentoPreco = "NENHUM" | "PROXIMO_0_50" | "PROXIMO_1_00" | "TERMINA_90"
export function somaPercentuais(margemAlvo: number, taxaPagamento: number, imposto: number): number {
  const soma = margemAlvo + taxaPagamento + imposto
  if (soma >= 100) throw new Error("A soma de margem, taxa e imposto precisa ser menor que 100%.")
  return soma
}
export function arredondarPreco(valorCentavos: number, modo: ModoArredondamentoPreco): number {
  if (modo === "NENHUM") return Math.round(valorCentavos)
  if (modo === "PROXIMO_0_50") return Math.ceil(valorCentavos / 50) * 50
  if (modo === "PROXIMO_1_00") return Math.ceil(valorCentavos / 100) * 100
  const reais = Math.floor(valorCentavos / 100)
  return (reais + (valorCentavos <= reais * 100 + 90 ? 0 : 1)) * 100 + 90
}
export function precoSugerido(custoTotalCentavos: number, margemAlvo: number, taxa: number, imposto: number, arredondamento: ModoArredondamentoPreco): number {
  const total = somaPercentuais(margemAlvo, taxa, imposto)
  return arredondarPreco(custoTotalCentavos / (1 - total / 100), arredondamento)
}
export function lucroUnitario(preco: number, custoTotal: number, taxa: number, imposto: number): number {
  return preco * (1 - (taxa + imposto) / 100) - custoTotal
}
export function margemReal(preco: number, custoTotal: number, taxa: number, imposto: number): number {
  return preco === 0 ? 0 : (lucroUnitario(preco, custoTotal, taxa, imposto) / preco) * 100
}
export function alertaDeMargem(real: number, alvo: number): "OK" | "ATENCAO" | "NEGATIVA" {
  return real < 0 ? "NEGATIVA" : real < alvo * 0.5 ? "ATENCAO" : "OK"
}
