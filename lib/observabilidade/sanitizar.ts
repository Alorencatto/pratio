const CHAVES_SENSIVEIS = new Set([
  "senha",
  "password",
  "passwordhash",
  "token",
  "refreshtoken",
  "accesstoken",
  "cookie",
  "cookies",
  "authorization",
  "secret",
  "segredo",
  "email",
  "telefone",
  "whatsapp",
  "documento",
  "cpf",
  "cnpj",
  "chavepix",
  "endereco",
  "enderecoentrega",
  "nomecliente",
  "clientenome",
])

function chaveEhSensivel(chave: string): boolean {
  const normalizada = chave.toLowerCase().replace(/[^a-z0-9]/g, "")
  if (CHAVES_SENSIVEIS.has(normalizada)) return true
  return (
    normalizada.includes("password") ||
    normalizada.includes("senha") ||
    normalizada.includes("token") ||
    normalizada.includes("secret") ||
    normalizada.includes("cookie")
  )
}

function sanitizarValor(valor: unknown, profundidade = 0): unknown {
  if (valor === null || valor === undefined) return valor
  if (profundidade > 4) return "[truncado]"
  if (typeof valor === "string") {
    return valor.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[email]")
  }
  if (typeof valor === "number" || typeof valor === "boolean") return valor
  if (Array.isArray(valor)) return valor.slice(0, 20).map((item) => sanitizarValor(item, profundidade + 1))
  if (typeof valor === "object") {
    const saida: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(valor as Record<string, unknown>)) {
      if (chaveEhSensivel(k)) {
        saida[k] = "[redigido]"
      } else {
        saida[k] = sanitizarValor(v, profundidade + 1)
      }
    }
    return saida
  }
  return String(valor)
}

/** Módulo isomórfico (client/edge/server) para remover PII e segredos de logs e eventos Sentry. */
export function sanitizarCamposDeLog(campos: Record<string, unknown>): Record<string, unknown> {
  return sanitizarValor(campos) as Record<string, unknown>
}
