import { ErroDeNegocio } from "@/lib/http/erros"

/** Prisma P2028: interactive transaction timed out / closed. */
export function ehTransacaoExpirada(erro: unknown): boolean {
  return typeof erro === "object" && erro !== null && "code" in erro && String(erro.code) === "P2028"
}

export function erroDeTransacaoExpirada(erro: unknown): ErroDeNegocio | null {
  if (!ehTransacaoExpirada(erro)) return null
  return new ErroDeNegocio(
    503,
    "TRANSACAO_EXPIRADA",
    "A operação demorou demais e foi cancelada. Tente novamente em instantes.",
  )
}

/**
 * Diagnóstico seguro para logs/respostas MCP: código Prisma e duração, sem tokens,
 * connection strings, payloads ou dados de negócio.
 */
export function mensagemDiagnosticoSegura(erro: unknown, duracaoMs: number): string {
  const codigo =
    typeof erro === "object" && erro !== null && "code" in erro ? String(erro.code) : "DESCONHECIDO"
  return `codigo=${codigo}; duracaoMs=${duracaoMs}`
}
