import type { StatusPedido } from "@/lib/generated/prisma/enums"

import { formatarJanelaEntrega } from "./entregas"

/** Pedido mínimo para a linha do tempo do Hoje (RF-501 / #149). */
export interface PedidoParaLinhaDoTempo {
  id: string
  numero: number
  cliente: string
  status: StatusPedido
  tipoEntrega: "RETIRADA" | "ENTREGA"
  janelaInicio: string | null
  janelaFim: string | null
  janela?: string | null
}

export interface CartaoNaLinhaDoTempo extends PedidoParaLinhaDoTempo {
  inicioMinutos: number
  fimMinutos: number
  esquerdaPercentual: number
  larguraPercentual: number
  faixa: number
  rotuloHorario: string
}

export interface MarcaDoEixo {
  minutos: number
  rotulo: string
  percentual: number
}

export interface LinhaDoTempoDeEntregas {
  eixoInicioMinutos: number
  eixoFimMinutos: number
  marcas: MarcaDoEixo[]
  comHorario: CartaoNaLinhaDoTempo[]
  semHorario: PedidoParaLinhaDoTempo[]
  totalFaixas: number
}

const DURACAO_PADRAO_MINUTOS = 60
const LARGURA_MINIMA_PERCENTUAL = 4

/** Converte "HH:MM" em minutos desde meia-noite; inválido → null. */
export function minutosDeHorario(horario: string | null | undefined): number | null {
  if (!horario) return null
  const parte = /^(\d{1,2}):(\d{2})$/.exec(horario.trim())
  if (!parte) return null
  const horas = Number(parte[1])
  const minutos = Number(parte[2])
  if (!Number.isInteger(horas) || !Number.isInteger(minutos) || horas > 23 || minutos > 59) return null
  return horas * 60 + minutos
}

export function formatarMinutosComoHorario(minutos: number): string {
  const normalizado = ((minutos % (24 * 60)) + 24 * 60) % (24 * 60)
  const horas = Math.floor(normalizado / 60)
  const mins = normalizado % 60
  return `${String(horas).padStart(2, "0")}:${String(mins).padStart(2, "0")}`
}

function intervaloDoPedido(pedido: PedidoParaLinhaDoTempo): { inicio: number; fim: number } | null {
  const inicio = minutosDeHorario(pedido.janelaInicio)
  const fim = minutosDeHorario(pedido.janelaFim)
  if (inicio === null && fim === null) return null
  if (inicio !== null && fim !== null) {
    if (fim > inicio) return { inicio, fim }
    return { inicio, fim: inicio + DURACAO_PADRAO_MINUTOS }
  }
  if (inicio !== null) return { inicio, fim: inicio + DURACAO_PADRAO_MINUTOS }
  const soFim = fim as number
  return { inicio: Math.max(0, soFim - DURACAO_PADRAO_MINUTOS), fim: soFim }
}

/** Atribui faixas para que intervalos sobrepostos não compartilhem a mesma linha. */
export function atribuirFaixas<T extends { inicioMinutos: number; fimMinutos: number }>(
  itens: readonly T[],
): (T & { faixa: number })[] {
  const ordenados = [...itens].sort(
    (a, b) => a.inicioMinutos - b.inicioMinutos || a.fimMinutos - b.fimMinutos,
  )
  const fimPorFaixa: number[] = []
  return ordenados.map((item) => {
    let faixa = fimPorFaixa.findIndex((fim) => fim <= item.inicioMinutos)
    if (faixa < 0) {
      faixa = fimPorFaixa.length
      fimPorFaixa.push(item.fimMinutos)
    } else {
      fimPorFaixa[faixa] = item.fimMinutos
    }
    return { ...item, faixa }
  })
}

function marcasDoEixo(inicio: number, fim: number): MarcaDoEixo[] {
  const span = Math.max(fim - inicio, 1)
  const passo = span > 8 * 60 ? 120 : 60
  const primeira = Math.ceil(inicio / passo) * passo
  const marcas: MarcaDoEixo[] = []
  for (let m = primeira; m <= fim; m += passo) {
    marcas.push({
      minutos: m,
      rotulo: formatarMinutosComoHorario(m),
      percentual: ((m - inicio) / span) * 100,
    })
  }
  if (marcas.length === 0) {
    marcas.push({
      minutos: inicio,
      rotulo: formatarMinutosComoHorario(inicio),
      percentual: 0,
    })
  }
  return marcas
}

/**
 * Monta a linha do tempo do dia: eixo nas janelas reais (não fixo 8h–20h),
 * faixa "Sem horário" para quem não tem janela, e faixas para sobreposição.
 */
export function montarLinhaDoTempoDeEntregas(
  pedidos: readonly PedidoParaLinhaDoTempo[],
): LinhaDoTempoDeEntregas {
  const semHorario: PedidoParaLinhaDoTempo[] = []
  const comIntervalo: (PedidoParaLinhaDoTempo & { inicioMinutos: number; fimMinutos: number; rotuloHorario: string })[] = []

  for (const pedido of pedidos) {
    const intervalo = intervaloDoPedido(pedido)
    if (!intervalo) {
      semHorario.push(pedido)
      continue
    }
    comIntervalo.push({
      ...pedido,
      inicioMinutos: intervalo.inicio,
      fimMinutos: intervalo.fim,
      rotuloHorario: formatarJanelaEntrega(pedido.janelaInicio, pedido.janelaFim),
    })
  }

  semHorario.sort((a, b) => a.numero - b.numero)

  if (comIntervalo.length === 0) {
    return {
      eixoInicioMinutos: 0,
      eixoFimMinutos: 60,
      marcas: [],
      comHorario: [],
      semHorario,
      totalFaixas: 0,
    }
  }

  let eixoInicio = Math.min(...comIntervalo.map((p) => p.inicioMinutos))
  let eixoFim = Math.max(...comIntervalo.map((p) => p.fimMinutos))
  if (eixoFim <= eixoInicio) eixoFim = eixoInicio + DURACAO_PADRAO_MINUTOS
  // Respiro nas pontas para o primeiro e o último cartão não colarem na borda.
  eixoInicio = Math.max(0, eixoInicio - 30)
  eixoFim = Math.min(24 * 60, eixoFim + 30)
  const span = eixoFim - eixoInicio

  const comFaixa = atribuirFaixas(comIntervalo)
  const comHorario: CartaoNaLinhaDoTempo[] = comFaixa.map((item) => {
    const esquerda = ((item.inicioMinutos - eixoInicio) / span) * 100
    const larguraBruta = ((item.fimMinutos - item.inicioMinutos) / span) * 100
    return {
      ...item,
      esquerdaPercentual: Math.max(0, Math.min(100, esquerda)),
      larguraPercentual: Math.max(LARGURA_MINIMA_PERCENTUAL, Math.min(100 - esquerda, larguraBruta)),
    }
  })

  return {
    eixoInicioMinutos: eixoInicio,
    eixoFimMinutos: eixoFim,
    marcas: marcasDoEixo(eixoInicio, eixoFim),
    comHorario,
    semHorario,
    totalFaixas: Math.max(...comHorario.map((c) => c.faixa), -1) + 1,
  }
}
