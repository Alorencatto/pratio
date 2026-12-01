import { createHash } from "node:crypto"

import { sanitizarCamposDeLog } from "./sanitizar"

export { sanitizarCamposDeLog } from "./sanitizar"

/** Pseudonimiza o `tenantId` para correlação em logs e Sentry sem expor identificadores diretos. */
export function pseudonimizarTenant(tenantId: string | null | undefined): string | undefined {
  if (!tenantId) return undefined
  return createHash("sha256").update(`pratio:tenant:${tenantId}`).digest("hex").slice(0, 12)
}

export interface CamposDeLog {
  requestId?: string
  tenantId?: string | null
  duracaoMs?: number
  status?: number
  [chave: string]: unknown
}

function montarRegistro(nivel: "info" | "warn", operacao: string, campos: CamposDeLog = {}): string {
  const { tenantId, ...resto } = campos
  const registro: Record<string, unknown> = {
    ts: new Date().toISOString(),
    nivel,
    operacao,
    ...(tenantId ? { tenantHash: pseudonimizarTenant(tenantId) } : {}),
    ...sanitizarCamposDeLog(resto),
  }
  return JSON.stringify(registro)
}

/** Log estruturado em JSON sem PII nem segredos (seção 6 e #29). */
export function logInfo(operacao: string, campos: CamposDeLog = {}): void {
  if (process.env.NODE_ENV === "test") return
  console.info(montarRegistro("info", operacao, campos))
}

export function logWarn(operacao: string, campos: CamposDeLog = {}): void {
  if (process.env.NODE_ENV === "test") return
  console.warn(montarRegistro("warn", operacao, campos))
}
