import { randomUUID } from "node:crypto"

import { ZodError } from "zod"

import { auditarChamadaMcp, contextoMcpAtual } from "@/lib/auth/mcp"
import { ErroDeNegocio } from "@/lib/http/erros"
import { erroDeTransacaoExpirada, mensagemDiagnosticoSegura } from "@/lib/services/assistente/erros-prisma"

export const ANOTACAO_LEITURA = { readOnlyHint: true as const }
export const ANOTACAO_ESCRITA = { readOnlyHint: false as const, destructiveHint: false as const }
export const ANOTACAO_DESTRUTIVA = { readOnlyHint: false as const, destructiveHint: true as const }

export type ResultadoConsulta = { dados: unknown; texto: string }

function mensagemZod(erro: ZodError): string {
  return erro.issues[0]?.message ?? "Parâmetros inválidos."
}

function respostaErro(texto: string) {
  return {
    isError: true as const,
    content: [{ type: "text" as const, text: texto }],
  }
}

function respostaOk(resultado: ResultadoConsulta) {
  return {
    content: [{ type: "text" as const, text: resultado.texto }],
    structuredContent: resultado.dados as Record<string, unknown>,
  }
}

export function chavePreparo(tokenId: string, enviada?: string) {
  const limpa = enviada?.trim()
  return limpa || `mcp:${tokenId}:${randomUUID()}`
}

export function textoDaPrevia(resultado: {
  previa?: unknown
  opcoes?: unknown
  acaoId?: string
  expiraEm?: Date | string
  status?: string
}) {
  if (resultado.opcoes) {
    return "Há mais de um item correspondente. Refine o nome do insumo."
  }
  const previa = resultado.previa
  if (previa && typeof previa === "object" && previa !== null && "texto" in previa && typeof previa.texto === "string") {
    const extras = [
      resultado.acaoId ? `acaoId: ${resultado.acaoId}` : null,
      resultado.expiraEm
        ? `expiraEm: ${typeof resultado.expiraEm === "string" ? resultado.expiraEm : resultado.expiraEm.toISOString()}`
        : null,
      "Confirme com pratio_acao_confirmar ou cancele com pratio_acao_cancelar.",
    ].filter(Boolean)
    return [previa.texto, ...extras].join("\n")
  }
  return JSON.stringify(resultado)
}

export async function executarTool(
  nome: string,
  executar: () => Promise<ResultadoConsulta>,
): Promise<ReturnType<typeof respostaOk> | ReturnType<typeof respostaErro>> {
  const ctx = contextoMcpAtual()
  const inicio = Date.now()
  try {
    const resultado = await executar()
    await auditarChamadaMcp({
      ctx,
      tool: nome,
      duracaoMs: Date.now() - inicio,
      status: "sucesso",
    })
    return respostaOk(resultado)
  } catch (erro) {
    const duracaoMs = Date.now() - inicio
    await auditarChamadaMcp({
      ctx,
      tool: nome,
      duracaoMs,
      status: "erro",
    })
    if (erro instanceof ZodError) return respostaErro(mensagemZod(erro))
    const transacao = erroDeTransacaoExpirada(erro)
    if (transacao) {
      return respostaErro(`${transacao.message} (tool=${nome}; ${mensagemDiagnosticoSegura(erro, duracaoMs)})`)
    }
    if (erro instanceof ErroDeNegocio) return respostaErro(erro.message)
    throw erro
  }
}
