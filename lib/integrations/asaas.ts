import { env } from "@/lib/config/env"

export class ErroAsaas extends Error {
  constructor(readonly status: number, mensagem: string) {
    super(mensagem)
    this.name = "ErroAsaas"
  }
}

interface ClienteAsaas {
  id: string
}

interface AssinaturaAsaas {
  id: string
  nextDueDate?: string
  value?: number
}

interface RespostaAsaas {
  errors?: Array<{ description?: string }>
}

async function chamarAsaas<T>(caminho: string, init: RequestInit): Promise<T> {
  const configuracao = env()
  if (configuracao.PAYMENT_GATEWAY !== "asaas" || !configuracao.ASAAS_API_KEY) {
    throw new ErroAsaas(503, "A cobrança ainda não está configurada para este ambiente.")
  }
  const resposta = await fetch(`${configuracao.ASAAS_API_URL.replace(/\/$/, "")}${caminho}`, {
    ...init,
    signal: AbortSignal.timeout(10_000),
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      access_token: configuracao.ASAAS_API_KEY,
      "User-Agent": "Pratio/1.0",
      ...init.headers,
    },
  })
  const corpo = (await resposta.json().catch(() => ({}))) as T & RespostaAsaas
  if (!resposta.ok) {
    const detalhe = corpo.errors?.map((erro) => erro.description).filter(Boolean).join("; ")
    throw new ErroAsaas(resposta.status, detalhe || "O gateway não aceitou a operação de cobrança.")
  }
  return corpo
}

export async function criarClienteAsaas(dados: { nome: string; email: string; referencia: string }) {
  return chamarAsaas<ClienteAsaas>("/customers", {
    method: "POST",
    body: JSON.stringify({ name: dados.nome, email: dados.email, externalReference: dados.referencia }),
  })
}

export async function criarAssinaturaAsaas(dados: {
  clienteId: string
  valorCentavos: number
  vencimento: string
  descricao: string
}) {
  return chamarAsaas<AssinaturaAsaas>("/subscriptions", {
    method: "POST",
    body: JSON.stringify({
      customer: dados.clienteId,
      billingType: "UNDEFINED",
      nextDueDate: dados.vencimento,
      value: dados.valorCentavos / 100,
      cycle: "MONTHLY",
      description: dados.descricao,
    }),
  })
}

export async function atualizarAssinaturaAsaas(id: string, dados: { valorCentavos: number; descricao: string }) {
  return chamarAsaas<AssinaturaAsaas>(`/subscriptions/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ value: dados.valorCentavos / 100, description: dados.descricao }),
  })
}

export async function cancelarAssinaturaAsaas(id: string): Promise<void> {
  await chamarAsaas<Record<string, unknown>>(`/subscriptions/${encodeURIComponent(id)}`, { method: "DELETE" })
}
