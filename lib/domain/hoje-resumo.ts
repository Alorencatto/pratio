import { TZDate } from "@date-fns/tz"

import { formatarReais } from "./rotulos"

/** Primeiro nome para saudação (ex.: "Maria Silva" → "Maria"). */
export function primeiroNome(nomeCompleto: string): string {
  const parte = nomeCompleto.trim().split(/\s+/)[0]
  return parte || nomeCompleto.trim()
}

/** Saudação pelo horário no fuso do negócio. */
export function saudacaoDoHorario(timezone: string, nome: string, agora = new Date()): string {
  const hora = new TZDate(agora, timezone).getHours()
  const quem = primeiroNome(nome)
  if (hora < 12) return `Bom dia, ${quem}`
  if (hora < 18) return `Boa tarde, ${quem}`
  return `Boa noite, ${quem}`
}

/** Formata "10:00" ou "10" → "10h" / "10h30". */
export function horarioAmigavel(hora: string | null | undefined): string | null {
  if (!hora) return null
  const [h, m] = hora.split(":")
  if (!h) return null
  const minutos = m && m !== "00" ? `h${m}` : "h"
  return `${Number(h)}${minutos}`
}

export type EntradaDoResumoDeHoje = {
  totalDePedidos: number
  pendentes: number
  entregas: number
  primeiraJanelaInicio?: string | null
  aReceberCentavos?: number
}

/**
 * Frase de resumo do dia com números já calculados no servidor.
 * Sem janela cadastrada, omite o horário da primeira entrega.
 */
export function resumoDoDia(entrada: EntradaDoResumoDeHoje): string {
  const partes: string[] = []
  if (entrada.entregas === 0) {
    partes.push(entrada.totalDePedidos === 0 ? "Nenhum pedido nesta data." : "Nenhuma entrega ou retirada nesta data.")
  } else {
    const rotulo = entrada.entregas === 1 ? "1 entrega ou retirada" : `${entrada.entregas} entregas ou retiradas`
    const horario = horarioAmigavel(entrada.primeiraJanelaInicio)
    partes.push(horario ? `${rotulo} hoje, a primeira às ${horario}.` : `${rotulo} hoje.`)
  }
  if (entrada.pendentes > 0) {
    partes.push(entrada.pendentes === 1 ? "Falta confirmar 1 pedido." : `Falta confirmar ${entrada.pendentes} pedidos.`)
  }
  if (entrada.aReceberCentavos !== undefined && entrada.aReceberCentavos > 0) {
    partes.push(`A receber: ${formatarReais(entrada.aReceberCentavos)}.`)
  }
  return partes.join(" ")
}

/** Contagem de itens que entram em "Precisa de você". */
export function totalPrecisaDeVoce(contagens: {
  pedidos: number
  nutricao: number
  inflacao: number
  validade: number
  divergencias: number
}): number {
  return (
    contagens.pedidos + contagens.nutricao + contagens.inflacao + contagens.validade + contagens.divergencias
  )
}
