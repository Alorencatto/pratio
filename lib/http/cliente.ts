/** Chamadas JSON do navegador para `app/api/**`. O cookie de sessão e o Origin vão automaticamente. */
export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    mensagem: string,
    readonly details?: { campo: string; mensagem: string }[],
  ) {
    super(mensagem)
    this.name = "ErroApi"
  }
}

export async function enviarJson<T = { ok: true }>(
  metodo: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  url: string,
  corpo?: unknown,
): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi(0, "SEM_CONEXAO", "Sem conexão. Verifique a internet e tente de novo.")
  }
  const dados = (await resposta.json().catch(() => null)) as
    | (T & { error?: string; code?: string; details?: ErroApi["details"] })
    | null
  if (!resposta.ok) {
    throw new ErroApi(
      resposta.status,
      dados?.code ?? "ERRO",
      dados?.error ?? "Não foi possível concluir. Tente novamente.",
      dados?.details,
    )
  }
  return dados as T
}

export const postar = <T = { ok: true }>(url: string, corpo?: unknown) => enviarJson<T>("POST", url, corpo)
export const atualizar = <T = { ok: true }>(url: string, corpo: unknown) => enviarJson<T>("PUT", url, corpo)
export const consultar = <T>(url: string) => enviarJson<T>("GET", url)
export const aplicarParcial = <T = { ok: true }>(url: string, corpo: unknown) => enviarJson<T>("PATCH", url, corpo)
export const excluir = <T = { ok: true }>(url: string) => enviarJson<T>("DELETE", url)
