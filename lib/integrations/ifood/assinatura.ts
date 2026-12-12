import { createHmac, timingSafeEqual } from "node:crypto"

/** Valida `X-IFood-Signature` (HMAC-SHA256 do body bruto com o client secret). */
export function validarAssinatura(corpoBruto: string, header: string | null, secret: string): boolean {
  if (!header || !secret) return false
  const esperado = createHmac("sha256", secret).update(corpoBruto, "utf8").digest("hex")
  const recebido = header.trim().toLowerCase().replace(/^sha256=/, "")
  try {
    const a = Buffer.from(esperado, "hex")
    const b = Buffer.from(recebido, "hex")
    return a.length === b.length && a.length > 0 && timingSafeEqual(a, b)
  } catch {
    return false
  }
}
