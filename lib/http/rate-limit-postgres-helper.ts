import { NextResponse } from "next/server"
import { verificarRateLimit } from "@/lib/domain/rate-limit-postgres"
import { ErroDeNegocio } from "./erros"

export interface ConfigRateLimitRota {
  chave: string
  limite: number
  janelaSegundos: number
}

/**
 * Verifica rate limit usando Postgres e retorna 429 com Retry-After se bloqueado.
 * Uso: await verificarRateLimitOuLancar({ chave: `login:${email}`, limite: 10, janelaSegundos: 900 })
 */
export async function verificarRateLimitOuLancar(config: ConfigRateLimitRota): Promise<void> {
  const resultado = await verificarRateLimit(config)
  
  if (!resultado.permitido && resultado.resetaEm) {
    const retryAfterSegundos = Math.max(1, Math.ceil((resultado.resetaEm.getTime() - Date.now()) / 1000))
    throw new ErroDeNegocio(
      429,
      "MUITAS_TENTATIVAS",
      "Muitas tentativas. Aguarde um pouco e tente de novo.",
      { headers: { "Retry-After": String(retryAfterSegundos) } }
    )
  }
}
