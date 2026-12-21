import { execFile } from "node:child_process"
import path from "node:path"

import { z } from "zod"

import {
  ROTAS_PROIBIDAS_DELTA,
  ROTAS_PROIBIDAS_MAX,
  ROTAS_PROIBIDAS_PAGUE_MENOS,
  ROTAS_PROIBIDAS_SONDA,
  ROTAS_PROIBIDAS_TENDA,
  garantirUrlPermitida,
} from "@/lib/domain/robots-mercado"

const ROTAS_POR_HOST: Record<string, readonly string[]> = {
  "superpaguemenos.com.br": ROTAS_PROIBIDAS_PAGUE_MENOS,
  "www.superpaguemenos.com.br": ROTAS_PROIBIDAS_PAGUE_MENOS,
  "svicente.com.br": [],
  "www.svicente.com.br": [],
  "tendaatacado.com.br": ROTAS_PROIBIDAS_TENDA,
  "www.tendaatacado.com.br": ROTAS_PROIBIDAS_TENDA,
  "sondadelivery.com.br": ROTAS_PROIBIDAS_SONDA,
  "www.sondadelivery.com.br": ROTAS_PROIBIDAS_SONDA,
  "maxatacadista.com.br": ROTAS_PROIBIDAS_MAX,
  "www.maxatacadista.com.br": ROTAS_PROIBIDAS_MAX,
  "loja.deltasuper.com.br": ROTAS_PROIBIDAS_DELTA,
  "www.loja.deltasuper.com.br": ROTAS_PROIBIDAS_DELTA,
}

const CAMINHOS_PRIVADOS = ["/login", "/carrinho", "/cadastro", "/checkout", "/minha-conta"] as const

export const LIMITE_MARKDOWN_PUBLICO = 12_000
export const TIMEOUT_CRAWL4AI_MS = 45_000

const SaidaCrawl4AiSchema = z.object({
  ok: z.boolean(),
  url: z.string().default(""),
  markdown: z.string().default(""),
  statusCode: z.number().int().nullable().default(null),
  erro: z.string().nullable().default(null),
})

export type SaidaCrawl4Ai = z.infer<typeof SaidaCrawl4AiSchema>

/** Só páginas públicas dos mercados configurados; nunca login, carrinho ou rota proibida pelo robots.txt. */
export function validarUrlPublicaDeMercado(url: string): URL {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error(`URL pública inválida para leitura assistida: ${url}`)
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error(`A leitura assistida só aceita páginas http(s) públicas: ${url}`)
  }
  const host = parsed.hostname.toLowerCase()
  const rotasDoHost = ROTAS_POR_HOST[host]
  if (!rotasDoHost) {
    throw new Error(`A leitura assistida só aceita páginas públicas dos mercados configurados: ${url}`)
  }
  garantirUrlPermitida(url, [...rotasDoHost, ...CAMINHOS_PRIVADOS])
  return parsed
}

function executarCrawl4Ai(url: string, opcoes: { python?: string; script?: string; timeoutMs?: number }): Promise<string> {
  const python = opcoes.python || process.env.CRAWL4AI_PYTHON || "python3"
  const script = opcoes.script
    || process.env.CRAWL4AI_SCRIPT
    || path.resolve(process.cwd(), "scripts/crawl4ai-pagina.py")
  const timeoutMs = opcoes.timeoutMs ?? TIMEOUT_CRAWL4AI_MS

  return new Promise((resolve, reject) => {
    execFile(
      python,
      [script, url],
      { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024, windowsHide: true },
      (erro, stdout, stderr) => {
        if (erro) {
          const detalhe = stderr?.trim() || erro.message
          reject(new Error(`Falha ao executar o Crawl4AI: ${detalhe}`))
          return
        }
        resolve(String(stdout))
      },
    )
  })
}

export function interpretarSaidaCrawl4Ai(saida: string): SaidaCrawl4Ai {
  let bruto: unknown
  try {
    bruto = JSON.parse(saida)
  } catch {
    throw new Error("O Crawl4AI não devolveu JSON válido para a página pública.")
  }
  const resultado = SaidaCrawl4AiSchema.safeParse(bruto)
  if (!resultado.success) {
    throw new Error("A saída do Crawl4AI não atende ao contrato esperado.")
  }
  return resultado.data
}

/**
 * Extrai markdown público via Crawl4AI com `check_robots_txt=True` no Python.
 * O resultado é limitado em tamanho antes de seguir para a IA.
 */
export async function extrairMarkdownPublicoComCrawl4Ai(
  url: string,
  deps: {
    runner?: (url: string, opcoes?: { timeoutMs?: number }) => Promise<string>
    timeoutMs?: number
    limiteCaracteres?: number
  } = {},
): Promise<string> {
  validarUrlPublicaDeMercado(url)
  const runner = deps.runner
    ?? ((alvo, opcoes) => executarCrawl4Ai(alvo, { timeoutMs: opcoes?.timeoutMs }))
  const saida = interpretarSaidaCrawl4Ai(await runner(url, { timeoutMs: deps.timeoutMs }))
  if (saida.ok && saida.url) validarUrlPublicaDeMercado(saida.url)
  if (!saida.ok || !saida.markdown.trim()) {
    throw new Error(
      `O Crawl4AI não conseguiu ler a página pública (robots.txt, bloqueio ou página vazia): ${url}`
      + (saida.erro ? ` — ${saida.erro}` : ""),
    )
  }
  const limite = deps.limiteCaracteres ?? LIMITE_MARKDOWN_PUBLICO
  return saida.markdown.trim().slice(0, limite)
}
