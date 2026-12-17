/** Chamadas JSON do navegador para `app/api/**`. O cookie de sessão e o Origin vão automaticamente. */
/** Detalhe de validação (422) por campo do formulário. */
export type DetalheDeCampoDaApi = { campo: string; mensagem: string }

function ehDetalheDeCampo(valor: unknown): valor is DetalheDeCampoDaApi {
  return (
    typeof valor === "object" && valor !== null && "campo" in valor && "mensagem" in valor
    && typeof (valor as { campo: unknown }).campo === "string"
    && typeof (valor as { mensagem: unknown }).mensagem === "string"
  )
}

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    mensagem: string,
    readonly details?: unknown[],
  ) {
    super(mensagem)
    this.name = "ErroApi"
  }

  /** Campos do formulário quando a API responde 422 (ou quando o detalhe segue esse formato). */
  get errosDeCampo(): DetalheDeCampoDaApi[] {
    return (this.details ?? []).filter(ehDetalheDeCampo)
  }
}

let renovacaoEmAndamento: Promise<boolean> | null = null

/** Uma única renovação por vez, compartilhada entre chamadas concorrentes (RF-002). */
function renovarSessao(): Promise<boolean> {
  renovacaoEmAndamento ??= fetch("/api/auth/refresh", { method: "POST" })
    .then((resposta) => resposta.ok)
    .catch(() => false)
    .finally(() => {
      renovacaoEmAndamento = null
    })
  return renovacaoEmAndamento
}

async function chamar(metodo: string, url: string, corpo?: unknown): Promise<Response> {
  try {
    return await fetch(url, {
      method: metodo,
      headers: corpo === undefined ? undefined : { "Content-Type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi(0, "SEM_CONEXAO", "Sem conexão. Verifique a internet e tente de novo.")
  }
}

export async function enviarJson<T = { ok: true }>(
  metodo: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  url: string,
  corpo?: unknown,
): Promise<T> {
  let resposta = await chamar(metodo, url, corpo)
  if (resposta.status === 401 && !url.startsWith("/api/auth/")) {
    if (await renovarSessao()) {
      resposta = await chamar(metodo, url, corpo)
    } else if (typeof window !== "undefined") {
      const destino = `${window.location.pathname}${window.location.search}`
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- cliente HTTP fora do React; expiração exige navegação limpa
      window.location.assign(`/login?destino=${encodeURIComponent(destino)}`)
    }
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
