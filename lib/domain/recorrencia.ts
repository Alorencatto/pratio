type RegraRecorrencia = {
  inicio: string
  frequencia: "SEMANAL" | "QUINZENAL" | "MENSAL"
  diasSemana: number[]
  depoisDe: string
}

function dataIso(data: Date): string {
  return data.toISOString().slice(0, 10)
}

export function proximaDataRecorrente(regra: RegraRecorrencia): string {
  const inicio = new Date(`${regra.inicio}T00:00:00Z`)
  const depois = new Date(`${regra.depoisDe}T00:00:00Z`)
  if (!Number.isFinite(inicio.getTime()) || !Number.isFinite(depois.getTime())) throw new Error("Data inválida")
  if (regra.frequencia === "MENSAL") {
    for (let mes = 0; mes < 2400; mes++) {
      const primeiro = new Date(Date.UTC(inicio.getUTCFullYear(), inicio.getUTCMonth() + mes, 1))
      const ultimo = new Date(Date.UTC(primeiro.getUTCFullYear(), primeiro.getUTCMonth() + 1, 0)).getUTCDate()
      primeiro.setUTCDate(Math.min(inicio.getUTCDate(), ultimo))
      if (primeiro > depois) return dataIso(primeiro)
    }
  } else {
    if (!regra.diasSemana.length || regra.diasSemana.some((dia) => !Number.isInteger(dia) || dia < 0 || dia > 6)) throw new Error("Selecione dias válidos")
    const cursor = new Date(Math.max(inicio.getTime(), depois.getTime() + 86400000))
    const segundaInicial = inicio.getTime() - ((inicio.getUTCDay() + 6) % 7) * 86400000
    for (let dia = 0; dia < 28; dia++, cursor.setUTCDate(cursor.getUTCDate() + 1)) {
      const semana = Math.floor((cursor.getTime() - segundaInicial) / (7 * 86400000))
      if (regra.diasSemana.includes(cursor.getUTCDay()) && (regra.frequencia === "SEMANAL" || semana % 2 === 0)) return dataIso(cursor)
    }
  }
  throw new Error("Não foi possível calcular a próxima data")
}
