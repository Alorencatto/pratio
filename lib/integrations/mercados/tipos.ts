import type { CodigoMercadoSalto } from "@/lib/generated/prisma/enums"

export type FetchMercado = (url: string, init?: RequestInit) => Promise<Response>

export type OfertaColetada = {
  codigoExterno: string
  nome: string
  url: string
  precoCentavos: number
}

export type ResultadoListaUrls = {
  urls: string[]
}

export type AdaptadorMercado = {
  codigo: CodigoMercadoSalto
  listarUrls: (fetchFn: FetchMercado) => Promise<string[]>
  lerOfertas: (fetchFn: FetchMercado, url: string) => Promise<OfertaColetada[]>
}

export const UA_MERCADO =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

export const PAUSA_ENTRE_REQUISICOES_MS = 300
export const ORCAMENTO_EXECUCAO_MS = 240_000
export const INTERVALO_MINIMO_COLETA_MS = 7 * 24 * 60 * 60 * 1000
export const INTERVALO_ATUALIZACAO_MANUAL_MS = 24 * 60 * 60 * 1000
