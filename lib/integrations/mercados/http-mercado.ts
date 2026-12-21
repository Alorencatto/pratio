import { garantirUrlPermitida } from "@/lib/domain/robots-mercado"

import { UA_MERCADO, type FetchMercado } from "./tipos"

const TENTATIVAS_HTTP = 4
const ESPERA_MAXIMA_RETRY_MS = 30_000

export class ErroHttpMercado extends Error {
  readonly status: number
  readonly url: string

  constructor(status: number, url: string) {
    super(`O mercado respondeu HTTP ${status} em ${url}.`)
    this.name = "ErroHttpMercado"
    this.status = status
    this.url = url
  }
}

export function ehUrlInexistente(erro: unknown): boolean {
  return erro instanceof ErroHttpMercado && (erro.status === 404 || erro.status === 410)
}

function esperaDoRetry(resposta: Response, tentativa: number): number {
  const cabecalho = resposta.headers.get("retry-after")
  if (cabecalho) {
    const segundos = Number(cabecalho)
    if (Number.isFinite(segundos) && segundos >= 0) {
      return Math.min(segundos * 1000, ESPERA_MAXIMA_RETRY_MS)
    }
  }
  return Math.min(1000 * 2 ** tentativa, ESPERA_MAXIMA_RETRY_MS)
}

export async function buscarTextoPublico(
  fetchFn: FetchMercado,
  url: string,
  proibidas: readonly string[] = [],
): Promise<string> {
  garantirUrlPermitida(url, proibidas)
  let ultima: Response | undefined
  for (let tentativa = 0; tentativa < TENTATIVAS_HTTP; tentativa++) {
    const resposta = await fetchFn(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "pt-BR,pt;q=0.9",
        "User-Agent": UA_MERCADO,
      },
      signal: AbortSignal.timeout(30_000),
    })
    ultima = resposta
    if (resposta.status === 429 || resposta.status === 503) {
      if (tentativa === TENTATIVAS_HTTP - 1) break
      await esperar(esperaDoRetry(resposta, tentativa))
      continue
    }
    if (resposta.status === 403 || resposta.status === 401) {
      throw new Error(`O mercado bloqueou o acesso público (HTTP ${resposta.status}) em ${url}.`)
    }
    if (!resposta.ok) {
      throw new ErroHttpMercado(resposta.status, url)
    }
    return resposta.text()
  }
  throw new ErroHttpMercado(ultima?.status ?? 429, url)
}

export function esperar(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const fetchPadrao: FetchMercado = (url, init) => fetch(url, init)
