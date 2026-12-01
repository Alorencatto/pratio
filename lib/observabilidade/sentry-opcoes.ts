import { sanitizarCamposDeLog } from "./sanitizar"

interface EventoSentryMinimo {
  user?: Record<string, unknown>
  request?: {
    cookies?: unknown
    headers?: Record<string, unknown>
    data?: unknown
    query_string?: unknown
  }
  extra?: Record<string, unknown>
  tags?: Record<string, unknown>
}

/** Remove PII e segredos antes de qualquer envio ao Sentry (seção 16 e #29). */
export function sanitizarEventoSentry<T extends EventoSentryMinimo>(evento: T): T {
  const copia = { ...evento }
  if (copia.user) {
    copia.user = copia.user.id ? { id: copia.user.id } : undefined
  }
  if (copia.request) {
    copia.request = {
      ...copia.request,
      cookies: undefined,
      headers: undefined,
      data: undefined,
      query_string: undefined,
    }
  }
  if (copia.extra) {
    copia.extra = sanitizarCamposDeLog(copia.extra)
  }
  if (copia.tags) {
    copia.tags = sanitizarCamposDeLog(copia.tags)
  }
  return copia
}

/**
 * Opções comuns do Sentry (cliente, servidor e edge).
 *
 * LGPD (seção 16): nada de dados pessoais por padrão. No Sentry 11 o antigo
 * `sendDefaultPii` foi substituído por `dataCollection` (docs/decisoes/0003).
 */
export const OPCOES_SENTRY_COMUNS = {
  environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV,
  release: process.env.SENTRY_RELEASE || process.env.VERCEL_GIT_COMMIT_SHA || undefined,
  tracesSampleRate: 0.1,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [] as never[],
    urlQueryParams: false,
    databaseQueryData: false,
    queues: false,
  },
  beforeSend<T extends EventoSentryMinimo>(event: T): T {
    return sanitizarEventoSentry(event)
  },
}
