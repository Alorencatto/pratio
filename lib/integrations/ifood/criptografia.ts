import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"

function chaveDe32Bytes(segredo: string): Buffer {
  if (/^[0-9a-fA-F]{64}$/.test(segredo)) return Buffer.from(segredo, "hex")
  const b64 = Buffer.from(segredo, "base64")
  if (b64.length === 32) return b64
  throw new Error("CHAVE_CRIPTOGRAFIA_INTEGRACOES deve ter 32 bytes (hex 64 ou base64).")
}

/** AES-256-GCM: retorna `iv:tag:ciphertext` em base64. */
export function cifrarTexto(texto: string, segredo: string): string {
  const chave = chaveDe32Bytes(segredo)
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", chave, iv)
  const cifrado = Buffer.concat([cipher.update(texto, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString("base64")}:${tag.toString("base64")}:${cifrado.toString("base64")}`
}

export function decifrarTexto(pacote: string, segredo: string): string {
  const [ivB64, tagB64, dadosB64] = pacote.split(":")
  if (!ivB64 || !tagB64 || !dadosB64) throw new Error("Pacote cifrado inválido.")
  const chave = chaveDe32Bytes(segredo)
  const decipher = createDecipheriv("aes-256-gcm", chave, Buffer.from(ivB64, "base64"))
  decipher.setAuthTag(Buffer.from(tagB64, "base64"))
  return Buffer.concat([decipher.update(Buffer.from(dadosB64, "base64")), decipher.final()]).toString("utf8")
}
