import { env } from "@/lib/config/env"

export interface RegraDeLimite {
  max: number
  janelaMs: number
}

type ResultadoLimite = { ok: true } | { ok: false; retryAfterSegundos: number }

/**
 * Rate limit em memória (janela deslizante). Vale por instância do servidor: suficiente para o piloto
 * (uma instância). Com mais de uma instância, trocar por Redis/Postgres (ADR 0004).
 */
const acessos = new Map<string, number[]>()

export function limitar(chave: string, regra: RegraDeLimite, agora: number = Date.now()): ResultadoLimite {
  const max = regra.max * env().RATE_LIMIT_MULTIPLICADOR
  const recentes = (acessos.get(chave) ?? []).filter((t) => agora - t < regra.janelaMs)
  if (recentes.length >= max) {
    acessos.set(chave, recentes)
    const maisAntigo = recentes[0] ?? agora
    return { ok: false, retryAfterSegundos: Math.max(1, Math.ceil((maisAntigo + regra.janelaMs - agora) / 1000)) }
  }
  recentes.push(agora)
  acessos.set(chave, recentes)
  if (acessos.size > 10_000) limparExpirados(agora, regra.janelaMs)
  return { ok: true }
}

function limparExpirados(agora: number, janelaMs: number): void {
  for (const [chave, tempos] of acessos) {
    if (tempos.every((t) => agora - t >= janelaMs)) acessos.delete(chave)
  }
}

export function reiniciarLimitesParaTestes(): void {
  acessos.clear()
}

export const LIMITES = {
  login: { max: 10, janelaMs: 15 * 60_000 },
  loginPorIp: { max: 40, janelaMs: 15 * 60_000 },
  cadastro: { max: 10, janelaMs: 60 * 60_000 },
  esqueciSenha: { max: 5, janelaMs: 60 * 60_000 },
  redefinirSenha: { max: 10, janelaMs: 60 * 60_000 },
  verificarEmail: { max: 20, janelaMs: 60 * 60_000 },
  refresh: { max: 120, janelaMs: 15 * 60_000 },
  uploadLogo: { max: 10, janelaMs: 15 * 60_000 },
  convite: { max: 30, janelaMs: 15 * 60_000 },
  /** API do assistente (n8n → Pratio): por canal+usuário do canal. */
  assistente: { max: 60, janelaMs: 60_000 },
  assistentePorIp: { max: 180, janelaMs: 60_000 },
} satisfies Record<string, RegraDeLimite>
