/** Erro de regra de negócio com status HTTP (seção 11.1). A mensagem vai ao usuário, em português. */
export class ErroDeNegocio extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown[]
  readonly headers?: Record<string, string>

  constructor(
    status: number,
    code: string,
    mensagem: string,
    opcoes: { details?: unknown[]; headers?: Record<string, string> } = {},
  ) {
    super(mensagem)
    this.name = "ErroDeNegocio"
    this.status = status
    this.code = code
    this.details = opcoes.details
    this.headers = opcoes.headers
  }
}

export const naoAutenticado = () => new ErroDeNegocio(401, "NAO_AUTENTICADO", "Faça login para continuar.")
export const semPermissao = () => new ErroDeNegocio(403, "SEM_PERMISSAO", "Você não tem permissão para isso.")
export const naoEncontrado = (o = "Registro") => new ErroDeNegocio(404, "NAO_ENCONTRADO", `${o} não encontrado.`)
export const conflito = (code: string, mensagem: string) => new ErroDeNegocio(409, code, mensagem)
