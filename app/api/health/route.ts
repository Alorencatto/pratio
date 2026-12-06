import { connection } from "next/server"

export async function GET() {
  // Nunca servir de cache: o healthcheck precisa refletir o estado atual.
  await connection()
  // Carrega Prisma só durante a requisição. A configuração do client exige
  // DATABASE_URL, que não precisa existir durante a coleta estática do build.
  const { verificarSaude } = await import("@/lib/services/plataforma/saude")
  const saude = await verificarSaude()
  return Response.json(saude, {
    status: saude.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  })
}
