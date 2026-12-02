import { prisma } from "@/lib/generated/prisma"

/**
 * Rate limit com janela deslizante em Postgres (Onda 4).
 * Alternativa ao rate limit em memória para ambientes com múltiplas instâncias.
 */

export interface ConfigRateLimit {
  /** Chave única (ex: "checkout:+5511999999999" ou "api:192.168.1.1") */
  chave: string
  /** Máximo de tentativas permitidas */
  limite: number
  /** Janela em segundos */
  janelaSegundos: number
}

export async function verificarRateLimit({ chave, limite, janelaSegundos }: ConfigRateLimit): Promise<{
  permitido: boolean
  tentativas: number
  resetaEm: Date
}> {
  const agora = new Date()
  const janelaInicio = new Date(agora.getTime() - janelaSegundos * 1000)

  try {
    // Limpa registros antigos
    await prisma.$executeRaw`
      DELETE FROM "RateLimitJanela"
      WHERE chave = ${chave} AND "createdAt" < ${janelaInicio}
    `

    // Conta tentativas na janela
    const tentativas = await prisma.rateLimitJanela.count({
      where: {
        chave,
        createdAt: {
          gte: janelaInicio,
        },
      },
    })

    if (tentativas >= limite) {
      // Encontra quando o próximo slot vai liberar
      const maisAntigo = await prisma.rateLimitJanela.findFirst({
        where: { chave },
        orderBy: { createdAt: "asc" },
      })

      const resetaEm = maisAntigo
        ? new Date(maisAntigo.createdAt.getTime() + janelaSegundos * 1000)
        : new Date(agora.getTime() + janelaSegundos * 1000)

      return { permitido: false, tentativas, resetaEm }
    }

    // Registra nova tentativa
    await prisma.rateLimitJanela.create({
      data: { chave },
    })

    return {
      permitido: true,
      tentativas: tentativas + 1,
      resetaEm: new Date(agora.getTime() + janelaSegundos * 1000),
    }
  } catch (erro) {
    // Em caso de erro, permite a operação (fail-open)
    console.info("Erro no rate limit:", erro)
    return {
      permitido: true,
      tentativas: 0,
      resetaEm: new Date(agora.getTime() + janelaSegundos * 1000),
    }
  }
}
