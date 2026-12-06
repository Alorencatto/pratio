/**
 * Validação pura da marcação leve de produção (RF-509 / D91).
 * Quantidade inteira ≥ 0; acima do planejado exige confirmação explícita.
 */

export type ResultadoValidacaoMarcacao =
  | { ok: true; quantidade: number }
  | { ok: false; mensagem: string }

export function validarQuantidadeMarcada(entrada: {
  quantidade: unknown
  quantidadePlanejada: number
  confirmarAcimaDoPlanejado?: boolean
}): ResultadoValidacaoMarcacao {
  const { quantidade, quantidadePlanejada, confirmarAcimaDoPlanejado = false } = entrada

  if (typeof quantidade !== "number" || !Number.isInteger(quantidade)) {
    return { ok: false, mensagem: "Informe uma quantidade inteira." }
  }
  if (quantidade < 0) {
    return { ok: false, mensagem: "A quantidade não pode ser negativa." }
  }
  if (quantidade > 2147483647) {
    return { ok: false, mensagem: "Quantidade acima do limite permitido." }
  }
  if (quantidade > quantidadePlanejada && !confirmarAcimaDoPlanejado) {
    return {
      ok: false,
      mensagem: "Quantidade acima do planejado. Confirme para salvar.",
    }
  }
  return { ok: true, quantidade }
}
