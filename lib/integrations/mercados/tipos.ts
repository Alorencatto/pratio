import {
  nomePrecisaDeTamanhoDaPagina,
  extrairTamanhoDaPaginaPublica,
} from "@/lib/integrations/mercados/tamanho-pagina"
import type { CodigoMercadoSalto } from "@/lib/generated/prisma/enums"

export type FetchMercado = (url: string, init?: RequestInit) => Promise<Response>

export type OfertaColetada = {
  codigoExterno: string
  nome: string
  url: string
  precoCentavos: number
  /** Tamanho lido na página pública/URL quando o nome sozinho não tem massa/volume. */
  tamanhoPagina?: string
}

export type ResultadoListaUrls = {
  urls: string[]
}

export type ContextoLeituraMercado = {
  /** CEP configurado da fonte. A Sonda só persiste preço da loja resolvida por esse CEP. */
  cep?: string
}

export type AdaptadorMercado = {
  codigo: CodigoMercadoSalto
  listarUrls: (fetchFn: FetchMercado, cep?: string) => Promise<string[]>
  lerOfertas: (fetchFn: FetchMercado, url: string, contexto?: ContextoLeituraMercado) => Promise<OfertaColetada[]>
}

export class ErroParserMercado extends Error {
  readonly url: string

  constructor(url: string, detalhe = "página sem nome ou preço público") {
    super(`A página pública do mercado não trouxe nome ou preço reconhecível (${detalhe}); possível mudança de layout: ${url}`)
    this.name = "ErroParserMercado"
    this.url = url
  }
}

export function tamanhoDaPaginaSeNecessario(nome: string, html: string, url: string): string | undefined {
  if (!nomePrecisaDeTamanhoDaPagina(nome)) return undefined
  const tamanho = extrairTamanhoDaPaginaPublica(html, url)
  return tamanho ?? undefined
}

export const UA_MERCADO =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"

export const PAUSA_ENTRE_REQUISICOES_MS = 300
export const ORCAMENTO_EXECUCAO_MS = 240_000
export const INTERVALO_MINIMO_COLETA_MS = 7 * 24 * 60 * 60 * 1000
export const INTERVALO_ATUALIZACAO_MANUAL_MS = 24 * 60 * 60 * 1000
