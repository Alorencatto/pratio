import { prisma } from "@/lib/prisma"
import { calcularRateLimit, type ConfigRateLimit, type ResultadoRateLimit } from "@/lib/domain/rate-limit"

/**
 * Rate limit com janela deslizante em Postgres (Onda 4).
 * Alternativa ao rate limit em memória para ambientes com múltiplas instâncias.
 */

/**
 * Verifica rate limit consultando e atualizando o banco.
 * Usa a lógica pura de lib/domain/rate-limit.ts
 */
export async function verificarRateLimit(config: ConfigRateLimit): Promise<ResultadoRateLimit> {
  const { chave, janelaSegundos } = config
  const agora = new Date()

  try {
    // Limpa registros antigos fora da janela
    const janelaInicio = new Date(agora.getTime() - janelaSegundos * 1000)
    await prisma.$executeRaw`
      DELETE FROM "RateLimitJanela" 
      WHERE chave = ${chave} 
      AND "createdAt" < ${janelaInicio}
    `

    // Busca tentativas na janela
    const tentativas = await prisma.rateLimitJanela.findMany({
      where: {
        chave,
        createdAt: { gte: janelaInicio },
      },
      select: { createdAt: true },
      orderBy: { createdAt: "asc" },
    })

    // Calcula se permite (lógica pura)
    const resultado = calcularRateLimit(config, tentativas, agora)

    // Se permitido, registra a nova tentativa
    if (resultado.permitido) {
      await prisma.rateLimitJanela.create({
        data: { chave },
      })
    }

    return resultado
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
