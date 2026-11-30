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

export async function postar<T = { ok: true }>(url: string, corpo?: unknown): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
