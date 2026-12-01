import { prisma } from "@/lib/prisma"

export interface StatusSaude {
  status: "ok" | "degradado"
  banco: "ok" | "erro"
  versao: string
  uptimeSegundos: number
  verificadoEm: string
}

/**
 * Verifica as dependências críticas. Usado por `GET /api/health` (healthcheck de prontidão, #29).
 * Retorna `status: "ok"` (HTTP 200) apenas quando o banco responde; caso contrário `"degradado"` (HTTP 503).
 */
export async function verificarSaude(): Promise<StatusSaude> {
  let banco: StatusSaude["banco"] = "ok"
  try {
    await prisma.$queryRaw`SELECT 1`
  } catch {
    banco = "erro"
  }
  return {
    status: banco === "ok" ? "ok" : "degradado",
    banco,
    versao: process.env.SENTRY_RELEASE || process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || "mvp",
    uptimeSegundos: Math.floor(process.uptime()),
    verificadoEm: new Date().toISOString(),
  }
}
