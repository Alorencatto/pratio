import { createHmac, timingSafeEqual } from "node:crypto"

import { ErroDeNegocio } from "@/lib/http/erros"

/** Comparação em tempo constante para segredos de cron e webhooks (#28). */
export function verificarSegredoConstante(recebido: string | null | undefined, esperado: string | undefined): boolean {
  if (!recebido || !esperado) return false
  const bufA = Buffer.from(recebido, "utf8")
  const bufB = Buffer.from(esperado, "utf8")
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

/** Valida assinatura HMAC-SHA256 de webhooks externos em tempo constante. */
export function verificarAssinaturaHmac(
  corpoBruto: string,
  assinaturaRecebida: string | null | undefined,
  segredo: string | undefined,
): boolean {
  if (!assinaturaRecebida || !segredo) return false
  const esperada = createHmac("sha256", segredo).update(corpoBruto, "utf8").digest("hex")
  const limpa = assinaturaRecebida.replace(/^sha256=/i, "").trim()
  return verificarSegredoConstante(limpa, esperada)
}

/** Exige `Authorization: Bearer <CRON_SECRET>` ou `x-cron-secret` em endpoints de cron. */
export function exigirSegredoCron(request: Request, segredo = process.env.CRON_SECRET): void {
  const auth = request.headers.get("authorization")
  const bearer = auth?.startsWith("Bearer ") ? auth.slice(7).trim() : null
  const headerDireto = request.headers.get("x-cron-secret")
  const recebido = bearer || headerDireto
  if (!verificarSegredoConstante(recebido, segredo)) {
    throw new ErroDeNegocio(401, "SEGREDO_INVALIDO", "Credencial de automação ausente ou inválida.")
  }
}
