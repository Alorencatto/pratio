import { TZDate } from "@date-fns/tz"
import { prazoLimite } from "./cardapio"

type RegraRecorrencia = {
  inicio: string
  frequencia: "SEMANAL" | "QUINZENAL" | "MENSAL"
  diasSemana: number[]
  depoisDe: string
}

export type NegocioDaRecorrencia = {
  timezone: string
  horarioCorte: string | null
  antecedenciaMinimaHoras: number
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

/** Primeira ocorrência depois de `depoisDe` cujo prazo de corte ainda não passou. */
export function primeiraOcorrenciaGeravel(
  regra: Omit<RegraRecorrencia, "depoisDe"> & { fim?: string | null },
  depoisDe: string,
  negocio: NegocioDaRecorrencia,
  agora: Date,
): { data: string | null; perdida: string | null } {
  let cursor = depoisDe
  let perdida: string | null = null
  for (let passo = 0; passo < 400; passo++) {
    const data = proximaDataRecorrente({ ...regra, depoisDe: cursor })
    if (regra.fim && data > regra.fim) return { data: null, perdida }
    if (prazoLimite(data, negocio, { corteEm: null }) >= agora) return { data, perdida }
    perdida ??= data
    cursor = data
  }
  throw new Error("Não foi possível calcular a próxima data")
}

export function prazoDaOcorrencia(data: string, negocio: NegocioDaRecorrencia): Date {
  return prazoLimite(data, negocio, { corteEm: null })
}

export function formatarInstanteNoFuso(instante: Date, timezone: string): { data: string; hora: string } {
  const local = new TZDate(instante, timezone)
  const dia = String(local.getDate()).padStart(2, "0")
  const mes = String(local.getMonth() + 1).padStart(2, "0")
  const hora = `${String(local.getHours()).padStart(2, "0")}:${String(local.getMinutes()).padStart(2, "0")}`
  return { data: `${dia}/${mes}`, hora }
}

export function textoDoPrazoDeCriacao(dataEntrega: string, negocio: NegocioDaRecorrencia): string {
  const prazo = formatarInstanteNoFuso(prazoDaOcorrencia(dataEntrega, negocio), negocio.timezone)
  return `O pedido será criado automaticamente até ${prazo.data} às ${prazo.hora} e entra como pendente.`
}

export function avisoDePrazoPerdido(perdida: string, primeira: string | null): string {
  const perdidaBr = perdida.split("-").reverse().join("/")
  if (!primeira) return `A entrega de ${perdidaBr} já passou do prazo e não há outra data com prazo aberto.`
  return `A entrega de ${perdidaBr} já passou do prazo; a primeira será ${primeira.split("-").reverse().join("/")}.`
}
