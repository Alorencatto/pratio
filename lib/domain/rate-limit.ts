/**
 * Lógica pura de rate limiting com janela deslizante (Onda 4).
 * Sem acesso ao banco - apenas cálculos.
 */

export interface ConfigRateLimit {
  /** Chave única (ex: "checkout:+5511999999999" ou "api:192.168.1.1") */
  chave: string
  /** Número máximo de tentativas permitidas na janela */
  limite: number
  /** Tamanho da janela em segundos */
  janelaSegundos: number
}

export interface ResultadoRateLimit {
  permitido: boolean
  tentativas: number
  resetaEm?: Date
}

export interface TentativaRateLimit {
  createdAt: Date
}

/**
 * Calcula se uma nova tentativa deve ser permitida com base nas tentativas existentes.
 * Lógica pura: recebe tentativas do banco, retorna se permite ou não.
 */
export function calcularRateLimit(
  config: ConfigRateLimit,
  tentativasExistentes: TentativaRateLimit[],
  agora: Date = new Date(),
): ResultadoRateLimit {
  const { limite, janelaSegundos } = config
  const janelaInicio = new Date(agora.getTime() - janelaSegundos * 1000)

  // Conta tentativas dentro da janela
  const tentativasNaJanela = tentativasExistentes.filter((t) => t.createdAt >= janelaInicio)
  const tentativas = tentativasNaJanela.length

  if (tentativas >= limite) {
    // Calcula quando a janela reseta (baseado na tentativa mais antiga)
    const maisAntiga = tentativasNaJanela.reduce((oldest, current) =>
      current.createdAt < oldest.createdAt ? current : oldest
    )
    const resetaEm = new Date(maisAntiga.createdAt.getTime() + janelaSegundos * 1000)

    return {
      permitido: false,
      tentativas,
      resetaEm,
    }
  }

  return {
    permitido: true,
    tentativas: tentativas + 1, // Incluindo a nova tentativa
    resetaEm: new Date(agora.getTime() + janelaSegundos * 1000),
  }
}
