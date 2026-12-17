import { ErroApi } from "@/lib/http/cliente"

/** Erro ligado a um campo do formulário. `campo` é o caminho do dado (ex.: "itens.0.quantidade"). */
export interface ErroDeCampo {
  campo: string
  mensagem: string
}

/** Id do elemento de um campo; o resumo de erros usa para levar o foco até ele. */
export function idDoCampo(campo: string): string {
  return `campo-${campo.replace(/[^a-zA-Z0-9_-]/g, "-")}`
}

/** Status de erro no formato do Astryx para o campo, ou undefined quando o campo está certo. */
export function statusDoCampo(erros: ErroDeCampo[], campo: string): { type: "error"; message: string } | undefined {
  const erro = erros.find((e) => e.campo === campo)
  return erro ? { type: "error", message: erro.mensagem } : undefined
}

/**
 * Converte a falha de uma chamada à API em erros de campo e texto geral.
 * O 422 traz `details` por campo, mas o texto do Zod no servidor vem em inglês:
 * `traduzir` devolve a mensagem em pt-BR que diz como corrigir; sem tradução, cai no texto do servidor.
 * `codigos` liga códigos de negócio (ex.: NOME_EM_USO) a um campo.
 */
export function errosDaApi(
  erro: unknown,
  traduzir: (campo: string) => string | undefined,
  codigos: Record<string, string> = {},
): { erros: ErroDeCampo[]; geral: string } {
  if (!(erro instanceof ErroApi)) return { erros: [], geral: "Não foi possível salvar. Verifique a conexão e tente de novo." }
  const detalhes = erro.errosDeCampo
  if (erro.status === 422 && detalhes.length) {
    const erros: ErroDeCampo[] = []
    for (const d of detalhes) {
      if (erros.some((e) => e.campo === d.campo)) continue
      erros.push({ campo: d.campo, mensagem: traduzir(d.campo) ?? d.mensagem })
    }
    return { erros, geral: "" }
  }
  const campo = erro.code ? codigos[erro.code] : undefined
  if (campo) return { erros: [{ campo, mensagem: erro.message }], geral: "" }
  return { erros: [], geral: erro.message }
}
