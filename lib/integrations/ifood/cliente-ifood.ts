import { env } from "@/lib/config/env"
import { cifrarTexto, decifrarTexto } from "@/lib/integrations/ifood/criptografia"
import { prisma } from "@/lib/prisma"

const BASE = "https://merchant-api.ifood.com.br"
const PROVEDOR = "ifood"

export type PedidoIfoodDetalhe = {
  id: string
  displayId?: string
  createdAt?: string
  preparationStartDateTime?: string
  merchant?: { id: string; name?: string }
  customer?: { name?: string; phone?: { number?: string; localizer?: string } }
  orderType?: string
  salesChannel?: string
  delivery?: {
    mode?: string
    deliveredBy?: string
    deliveryAddress?: Record<string, unknown>
    deliveryDateTime?: string
  }
  schedule?: { deliveryDateTimeStart?: string; deliveryDateTimeEnd?: string }
  items?: Array<{
    id: string
    name: string
    quantity: number
    unitPrice: number
    totalPrice?: number
    externalCode?: string
    observations?: string
  }>
  total?: {
    subTotal?: number
    deliveryFee?: number
    benefits?: number
    orderAmount?: number
    additionalFees?: number
  }
  payments?: {
    prepaid?: number
    pending?: number
    methods?: Array<{ method?: string; value?: number; prepaid?: boolean }>
  }
  benefits?: Array<{
    value?: number
    target?: string
    sponsorshipValues?: Array<{ name?: string; value?: number }>
  }>
  observations?: string
}

export type EventoIfood = {
  id: string
  code?: string
  fullCode?: string
  orderId?: string
  merchantId?: string
  createdAt?: string
  metadata?: Record<string, unknown>
}

type FetchLike = typeof fetch

export type ClienteIfood = {
  obterPedido(orderId: string): Promise<PedidoIfoodDetalhe>
  pollingEventos(merchantIds: string[]): Promise<EventoIfood[]>
  acknowledgment(eventoIds: string[]): Promise<void>
  confirmar(orderId: string): Promise<void>
  iniciarPreparo(orderId: string): Promise<void>
  prontoParaRetirada(orderId: string): Promise<void>
  despachar(orderId: string): Promise<void>
  pedirCancelamento(orderId: string, reason: { cancellationCode: string; reason?: string }): Promise<void>
  motivosCancelamento(orderId: string): Promise<Array<{ cancelCodeId: string; description: string }>>
}

async function tokenValido(fetchImpl: FetchLike): Promise<string> {
  const configuracao = env()
  const clientId = configuracao.IFOOD_CLIENT_ID
  const clientSecret = configuracao.IFOOD_CLIENT_SECRET
  const chave = configuracao.CHAVE_CRIPTOGRAFIA_INTEGRACOES
  if (!clientId || !clientSecret) throw new Error("IFOOD_CLIENT_ID/SECRET não configurados.")
  if (!chave) throw new Error("CHAVE_CRIPTOGRAFIA_INTEGRACOES não configurada.")

  const existente = await prisma.credencialPlataforma.findUnique({ where: { provedor: PROVEDOR } })
  const margemMs = 60_000
  if (existente?.expiraEm && existente.expiraEm.getTime() > Date.now() + margemMs) {
    return decifrarTexto(existente.tokenCifrado, chave)
  }

  const corpo = new URLSearchParams({
    grantType: "client_credentials",
    clientId,
    clientSecret,
  })
  const resposta = await fetchImpl(`${BASE}/authentication/v1.0/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: corpo.toString(),
  })
  if (!resposta.ok) throw new Error(`Falha ao obter token iFood (${resposta.status}).`)
  const json = (await resposta.json()) as { accessToken?: string; access_token?: string; expiresIn?: number; expires_in?: number }
  const token = json.accessToken ?? json.access_token
  const expiresIn = json.expiresIn ?? json.expires_in ?? 3600
  if (!token) throw new Error("Token iFood ausente na resposta.")
  const tokenCifrado = cifrarTexto(token, chave)
  const expiraEm = new Date(Date.now() + expiresIn * 1000)
  await prisma.credencialPlataforma.upsert({
    where: { provedor: PROVEDOR },
    create: { provedor: PROVEDOR, tokenCifrado, expiraEm },
    update: { tokenCifrado, expiraEm },
  })
  return token
}

async function comAuth<T>(
  fetchImpl: FetchLike,
  caminho: string,
  init: RequestInit = {},
  tentarRenovacao = true,
): Promise<T> {
  const token = await tokenValido(fetchImpl)
  const resposta = await fetchImpl(`${BASE}${caminho}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  })
  if (resposta.status === 401 && tentarRenovacao) {
    await prisma.credencialPlataforma.deleteMany({ where: { provedor: PROVEDOR } })
    return comAuth(fetchImpl, caminho, init, false)
  }
  if (resposta.status === 429) {
    const reset = Number(resposta.headers.get("X-RateLimit-Reset") || "1")
    throw new Error(`Rate limit iFood; retry após ${reset}s.`)
  }
  if (resposta.status === 202 || resposta.status === 204) return undefined as T
  if (!resposta.ok) {
    const texto = await resposta.text().catch(() => "")
    throw new Error(`iFood ${caminho} falhou (${resposta.status}): ${texto.slice(0, 200)}`)
  }
  if (resposta.status === 200) {
    const texto = await resposta.text()
    if (!texto) return undefined as T
    return JSON.parse(texto) as T
  }
  return undefined as T
}

export function criarClienteIfood(fetchImpl: FetchLike = fetch): ClienteIfood {
  return {
    obterPedido: (orderId) => comAuth(fetchImpl, `/order/v1.0/orders/${orderId}`),
    pollingEventos: async (merchantIds) => {
      const headers: Record<string, string> = {}
      if (merchantIds.length) headers["x-polling-merchants"] = merchantIds.join(",")
      const eventos = await comAuth<EventoIfood[]>(fetchImpl, "/events/v1.0/events:polling", { headers })
      return eventos ?? []
    },
    acknowledgment: async (eventoIds) => {
      if (!eventoIds.length) return
      await comAuth(fetchImpl, "/events/v1.0/events/acknowledgment", {
        method: "POST",
        body: JSON.stringify(eventoIds.map((id) => ({ id }))),
      })
    },
    confirmar: (orderId) => comAuth(fetchImpl, `/order/v1.0/orders/${orderId}/confirm`, { method: "POST", body: "{}" }),
    iniciarPreparo: (orderId) => comAuth(fetchImpl, `/order/v1.0/orders/${orderId}/startPreparation`, { method: "POST", body: "{}" }),
    prontoParaRetirada: (orderId) => comAuth(fetchImpl, `/order/v1.0/orders/${orderId}/readyToPickup`, { method: "POST", body: "{}" }),
    despachar: (orderId) => comAuth(fetchImpl, `/order/v1.0/orders/${orderId}/dispatch`, { method: "POST", body: "{}" }),
    pedirCancelamento: (orderId, reason) =>
      comAuth(fetchImpl, `/order/v1.0/orders/${orderId}/requestCancellation`, {
        method: "POST",
        body: JSON.stringify(reason),
      }),
    motivosCancelamento: async (orderId) => {
      const lista = await comAuth<Array<{ cancelCodeId: string; description: string }>>(
        fetchImpl,
        `/order/v1.0/orders/${orderId}/cancellationReasons`,
      )
      return lista ?? []
    },
  }
}
