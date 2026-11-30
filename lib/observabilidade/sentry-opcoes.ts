/**
 * Opções comuns do Sentry (cliente, servidor e edge).
 *
 * LGPD (seção 16): nada de dados pessoais por padrão. No Sentry 11 o antigo
 * `sendDefaultPii` foi substituído por `dataCollection` (docs/decisoes/0003).
 */
export const OPCOES_SENTRY_COMUNS = {
  environment: process.env.NODE_ENV,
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
}
