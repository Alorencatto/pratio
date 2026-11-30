import { prisma } from "@/lib/prisma"

export interface StatusSaude {
  status: "ok" | "degradado"
  banco: "ok" | "erro"
  verificadoEm: string
}

/** Verifica as dependências críticas. Usado por `GET /api/health` (healthcheck do deploy). */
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
    verificadoEm: new Date().toISOString(),
  }
}
